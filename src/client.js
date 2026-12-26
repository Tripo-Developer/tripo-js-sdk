/**
 * TripoClient — high-level facade for the Tripo3D v3 API.
 *
 * All generation-style methods return a `task_id` string. Use `waitForTask()`
 * to poll until the task settles, or `getTask()` for a single snapshot.
 *
 *   const client = new TripoClient({ apiKey: process.env.TRIPO_API_KEY });
 *   const taskId = await client.textToModel({ prompt: 'a cute cat' });
 *   const task = await client.waitForTask(taskId);
 *   console.log(task.output.model_url);
 */

import { HttpClient } from './http.js';
import {
  DEFAULT_BASE_URL,
  ModelVersion,
  RigModel,
  SegmentationMode,
  TaskStatus,
  TERMINAL_STATUSES,
} from './constants.js';
import { TripoError, TripoRequestError, TripoTaskError, TripoTimeoutError } from './errors.js';
import { readChatStream } from './chat.js';
import { readSegmentMaskStream } from './segment-mask.js';
import { compact, sleep, toFileDescriptor, toViewList } from './utils.js';

/** The most task IDs `POST /v3/tasks/list` accepts per call. */
export const MAX_LIST_TASKS = 100;

/** The most records `GET /v3/account/usage` returns per call. */
export const MAX_USAGE_LIMIT = 200;

/**
 * The column-major 4×4 identity matrix: the `smartSegment` `transform` for
 * a model that needs no adjustment.
 */
export const IDENTITY_TRANSFORM = Object.freeze([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);

/**
 * Replaces a shorter client timeout while the server runs a model: drawing a
 * segmentation mask can take over three minutes.
 */
const SEGMENT_MASK_TIMEOUT_MS = 300_000;

/**
 * The server ends a plain chat request after 60 seconds and a streamed one
 * after 300. A shorter client timeout is raised past that, so that the
 * server's own answer arrives.
 */
const CHAT_TIMEOUT_MS = 90_000;
const CHAT_STREAM_TIMEOUT_MS = 330_000;

export class TripoClient {
  /**
   * @param {{
   *   apiKey?: string,
   *   baseUrl?: string,
   *   fetch?: typeof globalThis.fetch,
   *   timeoutMs?: number,
   *   retries?: number,
   *   userAgent?: string,
   *   defaultHeaders?: Record<string, string>,
   * }} [options]
   */
  constructor(options = {}) {
    const apiKey = options.apiKey ?? readEnv('TRIPO_API_KEY');
    if (!apiKey) {
      throw new TypeError(
        'TripoClient: an API key is required. Pass `apiKey` or set the TRIPO_API_KEY environment variable.'
      );
    }
    this.http = new HttpClient({
      apiKey,
      baseUrl: options.baseUrl ?? DEFAULT_BASE_URL,
      fetch: options.fetch,
      timeoutMs: options.timeoutMs,
      retries: options.retries,
      userAgent: options.userAgent,
      defaultHeaders: options.defaultHeaders,
    });
  }

  // ─────────────────────────────── Account ──────────────────────────────────

  /**
   * GET /v3/account/balance
   * @returns {Promise<{ balance: number, frozen?: number, [k: string]: any }>}
   */
  getBalance() {
    return this.http.request('/account/balance');
  }

  /**
   * GET /v3/account/usage — credits consumed per task, newest first. Without
   * options the server returns the 50 most recent records.
   *
   * @param {{ limit?: number, offset?: number }} [options]
   *   `limit` is 1 to `MAX_USAGE_LIMIT`; `offset` skips that many of the
   *   most recent records.
   * @returns {Promise<import('./types.js').UsageRecord[]>}
   */
  async getUsage(options = {}) {
    const { limit, offset } = options;
    if (limit != null && !(Number.isInteger(limit) && limit >= 1 && limit <= MAX_USAGE_LIMIT)) {
      throw new RangeError(`getUsage: \`limit\` must be an integer from 1 to ${MAX_USAGE_LIMIT}, got ${limit}.`);
    }
    if (offset != null && !(Number.isInteger(offset) && offset >= 0)) {
      throw new RangeError(`getUsage: \`offset\` must be a non-negative integer, got ${offset}.`);
    }
    const data = await this.http.request('/account/usage', { query: { limit, offset } });
    return data ?? [];
  }

  /**
   * GET /v3/account/usage/history — tasks created in a time window with this
   * API key, newest first. Unlike `getUsage` it lists successful tasks only.
   * The server allows 60 calls per minute.
   *
   * @param {{
   *   start_time: string | Date,
   *   end_time: string | Date,
   *   page_size?: number,
   *   cursor?: string | null,
   * }} options
   *   `start_time` (inclusive) and `end_time` (exclusive) may span at most 31
   *   days; as strings they are RFC 3339 with a UTC offset. `page_size` is 1
   *   to 100 (server default 100). `cursor` is the previous page's
   *   `next_cursor`; keep the window unchanged while paging.
   * @returns {Promise<{ items: any[], has_more: boolean, next_cursor: string | null }>}
   */
  async getUsageHistory(options) {
    const { start_time, end_time, page_size, cursor } = options ?? {};
    if (!start_time || !end_time) {
      throw new TypeError('getUsageHistory: `start_time` and `end_time` are required.');
    }
    const iso = (t) => (t instanceof Date ? t.toISOString() : t);
    return this.http.request('/account/usage/history', {
      query: { start_time: iso(start_time), end_time: iso(end_time), page_size, cursor },
    });
  }

  // ─────────────────────────────── Files ────────────────────────────────────

  /**
   * POST /v3/files — upload a raw file blob and receive a `file_token`.
   *
   * Accepts anything a browser/Node FormData can handle:
   *   - a `Blob` / `File`
   *   - a Node `Buffer` (wrapped in a Blob)
   *   - a Node `Readable` stream (Node 18+)
   *
   * @param {Blob | ArrayBuffer | Uint8Array | NodeJS.ReadableStream} file
   * @param {{ filename?: string, contentType?: string }} [options]
   * @returns {Promise<{ file_token: string, [k: string]: any }>}
   */
  async uploadFile(file, options = {}) {
    const form = new FormData();
    const blob = await coerceToBlob(file, options.contentType);
    form.append('file', blob, options.filename ?? 'upload.bin');
    return this.http.request('/files', { method: 'POST', body: form });
  }

  /**
   * POST /v3/files/presign — reserve a `file_token` and a URL to PUT the
   * file to. Most callers want `uploadLargeFile`, which also performs the
   * PUT.
   *
   * @param {string} format  File extension such as `'glb'` or `'png'`; a
   *   leading dot is ignored.
   * @returns {Promise<{ presigned_url: string, file_token: string, expires_in: number }>}
   */
  presignUpload(format) {
    const ext = normalizeFormat(format);
    if (!ext) throw new TypeError('presignUpload: `format` (file extension) is required.');
    return this.http.request('/files/presign', { method: 'POST', json: { format: ext } });
  }

  /**
   * Upload a file straight to storage and return its `file_token`. This is
   * the recommended path for files over 60 MB: the file never passes
   * through the API server.
   *
   * Storage needs the exact size up front, so streams are not accepted. For
   * a file on disk in Node, pass `await fs.openAsBlob(path)` (Node 20+),
   * which streams from disk instead of loading the file into memory.
   *
   * The upload is bounded by `signal` only, not the client `timeoutMs`, and
   * is not retried.
   *
   * @param {Blob | ArrayBuffer | ArrayBufferView} file
   * @param {{ format?: string, signal?: AbortSignal }} [options]
   *   `format` is the file extension; it defaults to the extension of
   *   `file.name` for a `File`.
   * @returns {Promise<{ file_token: string }>}
   */
  async uploadLargeFile(file, options = {}) {
    const isBlob = typeof Blob !== 'undefined' && file instanceof Blob;
    if (!isBlob && !(file instanceof ArrayBuffer) && !ArrayBuffer.isView(file)) {
      throw new TypeError(
        'uploadLargeFile: `file` must be a Blob, ArrayBuffer or typed array. For a file on disk, pass `await fs.openAsBlob(path)`.'
      );
    }
    const name = /** @type {any} */ (file).name;
    const format = options.format ?? (typeof name === 'string' && name.includes('.') ? name.split('.').pop() : undefined);
    if (!normalizeFormat(format)) {
      throw new TypeError('uploadLargeFile: `format` (file extension) is required when the file has no name.');
    }
    const { presigned_url, file_token } = await this.presignUpload(/** @type {string} */ (format));
    const res = await this.http.external(presigned_url, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/octet-stream' },
      body: file,
      signal: options.signal,
    });
    if (!res.ok) {
      const body = await res.text().catch(() => '');
      throw new TripoRequestError(`Upload to storage failed: HTTP ${res.status} ${res.statusText}`, {
        status: res.status,
        statusText: res.statusText,
        body,
      });
    }
    return { file_token };
  }

  // ────────────────────────── Task management ───────────────────────────────

  /**
   * GET /v3/tasks/{task_id}
   * @param {string} taskId
   * @returns {Promise<import('./types.js').Task>}
   */
  getTask(taskId) {
    if (!taskId) throw new TypeError('getTask: `taskId` is required.');
    return this.http.request(`/tasks/${encodeURIComponent(taskId)}`);
  }

  /**
   * POST /v3/tasks/list — batch query up to `MAX_LIST_TASKS` tasks in one
   * round trip. `tasks` is keyed by task_id; IDs the server cannot find
   * (unknown, expired, or created with a different API key) are listed in
   * `missed` rather than raising an error.
   *
   * @param {string[]} taskIds
   * @returns {Promise<{ tasks: Record<string, import('./types.js').Task>, missed: string[] }>}
   */
  async listTasks(taskIds) {
    if (!Array.isArray(taskIds) || taskIds.length === 0) {
      throw new TypeError('listTasks: `taskIds` must be a non-empty array.');
    }
    if (taskIds.length > MAX_LIST_TASKS) {
      throw new RangeError(`listTasks: at most ${MAX_LIST_TASKS} task IDs per call, got ${taskIds.length}.`);
    }
    const data = await this.http.request('/tasks/list', {
      method: 'POST',
      json: { task_ids: taskIds },
    });
    return { ...data, tasks: data?.tasks ?? {}, missed: data?.missed ?? [] };
  }

  /**
   * Poll a task until it reaches a terminal state.
   *
   * @param {string} taskId
   * @param {{
   *   pollingIntervalMs?: number,
   *   timeoutMs?: number,
   *   signal?: AbortSignal,
   *   onProgress?: (task: import('./types.js').Task) => void,
   *   throwOnFailure?: boolean,
   * }} [options]
   * @returns {Promise<import('./types.js').Task>}
   */
  async waitForTask(taskId, options = {}) {
    const {
      pollingIntervalMs = 2000,
      timeoutMs,
      signal,
      onProgress,
      throwOnFailure = true,
    } = options;
    const started = Date.now();

    for (;;) {
      const task = await this.getTask(taskId);
      onProgress?.(task);

      if (TERMINAL_STATUSES.includes(task.status)) {
        if (throwOnFailure && task.status !== TaskStatus.SUCCESS) {
          throw new TripoTaskError(task);
        }
        return task;
      }

      if (timeoutMs !== undefined && Date.now() - started >= timeoutMs) {
        throw new TripoTimeoutError(taskId, timeoutMs);
      }

      await sleep(pollingIntervalMs, signal);
    }
  }

  // ─────────────────────────── 3D Generation ────────────────────────────────

  /**
   * POST /v3/generation/text-to-model
   *
   * `model` defaults to `ModelVersion.H3_1` when unset: the API currently
   * rejects generation requests that omit it.
   *
   * @param {{
   *   prompt: string,
   *   model?: string,
   *   negative_prompt?: string,
   *   image_seed?: number,
   *   model_seed?: number,
   *   texture_seed?: number,
   *   texture?: boolean,
   *   pbr?: boolean,
   *   texture_quality?: 'fast' | 'standard' | 'detailed' | 'extreme',
   *   geometry_quality?: 'standard' | 'detailed',
   *   face_limit?: number,
   *   auto_size?: boolean,
   *   // `quad` forces the output format to FBX rather than GLB.
   *   // `ModelVersion.H3_5` and `ModelVersion.P1` reject it.
   *   quad?: boolean,
   *   // Enhances a low-resolution input; only `ModelVersion.H3_5` accepts it.
   *   upscale?: boolean,
   *   smart_low_poly?: boolean,
   *   generate_parts?: boolean,
   *   compress?: string,
   *   export_uv?: boolean,
   *   export_orientation?: '+x' | '-x' | '+y' | '-y',
   *   texture_version?: string,
   *   delight?: boolean,
   *   style?: string,
   *   [key: string]: any,
   * }} params
   * @returns {Promise<string>} task_id
   */
  async textToModel(params) {
    if (!params?.prompt) throw new TypeError('textToModel: `prompt` is required.');
    const { data, task_id } = await this.#createTask('/generation/text-to-model', {
      ...params,
      model: params.model ?? ModelVersion.H3_1,
    });
    return task_id ?? data?.task_id;
  }

  /**
   * POST /v3/generation/image-to-model
   *
   * `model` defaults to `ModelVersion.H3_1` when unset, as for
   * `textToModel`.
   *
   * @param {{
   *   input: string | { file_token?: string, url?: string, object?: { bucket: string, key: string } },
   *   model?: string,
   *   enable_image_autofix?: boolean,
   *   model_seed?: number,
   *   texture_seed?: number,
   *   texture?: boolean,
   *   pbr?: boolean,
   *   texture_quality?: 'fast' | 'standard' | 'detailed' | 'extreme',
   *   texture_alignment?: 'original_image' | 'geometry',
   *   geometry_quality?: 'standard' | 'detailed',
   *   face_limit?: number,
   *   auto_size?: boolean,
   *   orientation?: 'default' | 'align_image',
   *   // `quad` forces the output format to FBX rather than GLB.
   *   // `ModelVersion.H3_5` and `ModelVersion.P1` reject it.
   *   quad?: boolean,
   *   // Enhances a low-resolution input; only `ModelVersion.H3_5` accepts it.
   *   upscale?: boolean,
   *   smart_low_poly?: boolean,
   *   generate_parts?: boolean,
   *   compress?: string,
   *   export_uv?: boolean,
   *   export_orientation?: '+x' | '-x' | '+y' | '-y',
   *   texture_version?: string,
   *   delight?: boolean,
   *   style?: string,
   *   [key: string]: any,
   * }} params
   * @returns {Promise<string>} task_id
   */
  async imageToModel(params = {}) {
    const { input, file, image, file_token, url, ...rest } = params;
    const descriptor = input ?? file ?? image ?? file_token ?? url;
    if (!descriptor) {
      throw new TypeError('imageToModel: `input` is required (url, file_token, or task_id).');
    }
    const payload = { input: toFileDescriptor(descriptor), ...rest, model: rest.model ?? ModelVersion.H3_1 };
    const { task_id } = await this.#createTask('/generation/image-to-model', payload);
    return task_id;
  }

  /**
   * POST /v3/generation/multiview-to-model
   *
   * Provide exactly one of:
   *   - `views` (recommended): 2 to 4 images keyed by angle, e.g.
   *     `{ front: 'file_a', back: 'https://…' }`. The front view is required.
   *   - `inputs`: exactly 4 items in [front, left, back, right] order, with
   *     `null` for the views to skip. The front view and at least one other
   *     are required.
   *   - `input_task_id`: reuse the 4-view output of an earlier
   *     `imageToMultiview` or `editMultiview` task.
   *
   * `model` defaults to `ModelVersion.H3_1` when unset, as for
   * `textToModel`.
   *
   * @param {{
   *   views?: Partial<Record<'front' | 'left' | 'back' | 'right', any>>,
   *   inputs?: Array<string | { file_token?: string, url?: string, object?: object } | null>,
   *   input_task_id?: string,
   *   model?: string,
   *   texture_version?: string,
   *   delight?: boolean,
   *   [key: string]: any,
   * }} params
   * @returns {Promise<string>} task_id
   */
  async multiviewToModel(params = {}) {
    const { views, inputs, input_task_id, ...rest } = params;
    const given = [views, inputs, input_task_id].filter((v) => v != null).length;
    if (given === 0) {
      throw new TypeError('multiviewToModel: provide `views`, `inputs` (length 4) or `input_task_id`.');
    }
    if (given > 1) {
      throw new TypeError('multiviewToModel: `views`, `inputs` and `input_task_id` are mutually exclusive.');
    }

    const payload = { ...rest, model: rest.model ?? ModelVersion.H3_1 };
    if (views) {
      payload.inputs = toViewList(views, 'multiviewToModel: `views`');
    } else if (inputs) {
      if (inputs.length !== 4) {
        throw new RangeError('multiviewToModel: `inputs` must contain exactly 4 items [front, left, back, right].');
      }
      if (!inputs[0]) {
        throw new TypeError('multiviewToModel: the front view (`inputs[0]`) is required.');
      }
      if (inputs.filter(Boolean).length < 2) {
        throw new RangeError('multiviewToModel: at least 2 views are required.');
      }
      payload.inputs = inputs.map((f) => (f ? toFileDescriptor(f) : ''));
    } else {
      payload.inputs = [{ task_id: input_task_id }];
    }

    const { task_id } = await this.#createTask('/generation/multiview-to-model', payload);
    return task_id;
  }

  /**
   * POST /v3/generation/image-to-splat — reconstruct a 3D Gaussian splat
   * from one image. The finished task's `output.model_url` points to a
   * `.splat` file.
   *
   * @param {{ input: string, model_seed?: number, [k: string]: any }} params
   *   `input` is a file_token or URL of a PNG, JPEG or WebP image, or the
   *   task_id of an earlier image generation task.
   * @returns {Promise<string>} task_id
   */
  async imageToSplat(params) {
    if (!params?.input) throw new TypeError('imageToSplat: `input` is required (url, file_token, or task_id).');
    const { task_id } = await this.#createTask('/generation/image-to-splat', params);
    return task_id;
  }

  /**
   * POST /v3/generation/image-to-depth — estimate a depth map from one image.
   * The finished task reports it in `output.depth_image_url`.
   *
   * @param {{ input: string, kind?: 'gray' | 'color', process_res?: number, [k: string]: any }} params
   *   `input` is a file_token or URL of an image, or the task_id of an earlier
   *   image generation task. `process_res` is the processing resolution, from
   *   126 to 2016 (server default 504).
   * @returns {Promise<string>} task_id
   */
  async imageToDepth(params) {
    if (!params?.input) throw new TypeError('imageToDepth: `input` is required (url, file_token, or task_id).');
    const { task_id } = await this.#createTask('/generation/image-to-depth', params);
    return task_id;
  }

  // ───────────────────────── Image generation ───────────────────────────────

  /**
   * POST /v3/generation/text-to-image
   *
   * Several fields are only honoured by a subset of the `ImageModel`
   * values: `quality` by `chat_image_2` and the 2.5 models (others reject
   * the request), `background` by the 2.5 models, and `aspect_ratio` by
   * the banana models — seedream and chat_image use `size` instead.
   *
   * @param {{
   *   prompt?: string,
   *   model?: string,
   *   size?: string,
   *   quality?: string,
   *   background?: string,
   *   aspect_ratio?: string,
   *   output_format?: 'png' | 'jpeg',
   *   watermark?: boolean,
   *   template?: string,
   *   [k: string]: any,
   * }} params
   * @returns {Promise<string>} task_id
   */
  async textToImage(params) {
    if (!params?.prompt && !params?.template) {
      throw new TypeError('textToImage: `prompt` is required unless `template` is set.');
    }
    const { task_id } = await this.#createTask('/generation/text-to-image', params);
    return task_id;
  }

  /**
   * POST /v3/generation/image-to-image — edit, style transfer, or
   * multi-image fusion.
   *
   * Pass one reference image as `input`, or several as `inputs` and refer
   * to them from the prompt as `image[1]`, `image[2]` and so on. The
   * ceiling depends on the model: 4 for seedream, 10 for banana, 16 for
   * chat_image. `inputs` takes URLs and file_tokens only; a task_id must go
   * in `input`.
   *
   * Note that `seedream_v5` is the only seedream model this endpoint
   * accepts — `seedream_v4` is text-to-image only.
   *
   * @param {{
   *   input?: any,
   *   inputs?: any[],
   *   prompt?: string,
   *   model?: string,
   *   size?: string,
   *   quality?: string,
   *   background?: string,
   *   aspect_ratio?: string,
   *   output_format?: 'png' | 'jpeg',
   *   template?: string,
   *   [k: string]: any,
   * }} params
   * @returns {Promise<string>} task_id
   */
  async imageToImage(params = {}) {
    const { input, inputs, file, ...rest } = params;
    const single = input ?? file;
    if (!single && !inputs?.length) {
      throw new TypeError('imageToImage: `input` or `inputs` is required.');
    }
    if (single && inputs?.length) {
      throw new TypeError('imageToImage: `input` and `inputs` are mutually exclusive.');
    }
    if (!rest.prompt && !rest.template) {
      throw new TypeError('imageToImage: `prompt` is required unless `template` is set.');
    }

    const payload = single
      ? { input: toFileDescriptor(single), ...rest }
      : { inputs: inputs.map(toFileDescriptor), ...rest };
    const { task_id } = await this.#createTask('/generation/image-to-image', payload);
    return task_id;
  }

  /**
   * POST /v3/generation/image-to-multiview
   * @param {{ input?: any, [k: string]: any }} params
   * @returns {Promise<string>} task_id
   */
  async imageToMultiview(params = {}) {
    const { input, file, ...rest } = params;
    const descriptor = input ?? file;
    if (!descriptor) {
      throw new TypeError('imageToMultiview: `input` is required (url, file_token, or task_id).');
    }
    const payload = { input: toFileDescriptor(descriptor), ...rest };
    const { task_id } = await this.#createTask('/generation/image-to-multiview', payload);
    return task_id;
  }

  /**
   * POST /v3/generation/edit-multiview — apply per-view edits to a
   * previously generated multiview set.
   *
   * `input` must be the task_id of an earlier successful `imageToMultiview`
   * task; nothing else is accepted.
   *
   * @param {{
   *   input: string,
   *   prompts: Array<{ prompt: string, view: 'front' | 'left' | 'back' | 'right' }>,
   *   [k: string]: any,
   * }} params
   * @returns {Promise<string>} task_id
   */
  async editMultiview(params = {}) {
    const { input, original_task_id, prompts, ...rest } = params;
    const descriptor = input ?? original_task_id;
    if (!descriptor) {
      throw new TypeError('editMultiview: `input` is required (the task_id of an imageToMultiview task).');
    }
    if (!prompts?.length || prompts.length > 4) {
      throw new RangeError('editMultiview: `prompts` must contain 1 to 4 items.');
    }
    const payload = { input: toFileDescriptor(descriptor), prompts, ...rest };
    const { task_id } = await this.#createTask('/generation/edit-multiview', payload);
    return task_id;
  }

  // ───────────────────────── Model post-processing ──────────────────────────

  /**
   * POST /v3/models/texture — re-texture an existing model.
   *
   * `texture_prompt` guides the new texture: `text`, `image` and `images`
   * are mutually exclusive, and `style_image` may only accompany `text`.
   * `images` takes 2 to 4 reference images keyed by angle, like
   * `multiviewToModel`'s `views`. The prompt may be omitted for models
   * generated by Tripo, which then reuse their original prompt.
   *
   * The top-level `text_prompt`, `image_prompt` and `style_image` fields
   * are deprecated: the API ignores them, so this method moves them into
   * `texture_prompt`. They will be removed in 1.0.
   *
   * @param {{
   *   input: string,
   *   model?: string,
   *   texture_prompt?: {
   *     text?: string,
   *     image?: any,
   *     images?: Partial<Record<'front' | 'left' | 'back' | 'right', any>>,
   *     style_image?: any,
   *   },
   *   texture?: boolean,
   *   pbr?: boolean,
   *   model_seed?: number,
   *   texture_seed?: number,
   *   texture_quality?: 'fast' | 'standard' | 'detailed',
   *   texture_alignment?: 'original_image' | 'geometry',
   *   delight?: boolean,
   *   compress?: string,
   *   bake?: boolean,
   *   part_names?: string[],
   *   text_prompt?: string,
   *   image_prompt?: any,
   *   style_image?: any,
   *   [k: string]: any,
   * }} params
   */
  async textureModel(params) {
    if (!params?.input) throw new TypeError('textureModel: `input` (source task_id) is required.');
    const { text_prompt, image_prompt, style_image, texture_prompt, ...rest } = params;
    let prompt = texture_prompt;
    if (text_prompt != null || image_prompt != null || style_image != null) {
      if (texture_prompt != null) {
        throw new TypeError(
          'textureModel: the deprecated `text_prompt`, `image_prompt` and `style_image` fields cannot be combined with `texture_prompt`.'
        );
      }
      prompt = { text: text_prompt, image: image_prompt, style_image };
    }
    const payload = { ...rest };
    if (prompt != null) payload.texture_prompt = normalizeTexturePrompt(prompt);
    const { task_id } = await this.#createTask('/models/texture', payload);
    return task_id;
  }

  /**
   * POST /v3/models/convert — convert a completed model to another format.
   *
   * `scale_mode` and `scale_value` go together: the value is a multiplier for
   * `ScaleMode.FACTOR`, and otherwise the target size in meters (0.1 for
   * 100 mm). `scale_factor` is the older form of `ScaleMode.FACTOR` and
   * cannot be combined with them.
   *
   * @param {{
   *   input: string,
   *   format: 'GLTF' | 'GLB' | 'USDZ' | 'FBX' | 'OBJ' | 'STL' | '3MF',
   *   quad?: boolean,
   *   face_limit?: number,
   *   texture_size?: number,
   *   texture_format?: string,
   *   flatten_bottom?: boolean,
   *   flatten_bottom_threshold?: number,
   *   pivot_to_center_bottom?: boolean,
   *   with_animation?: boolean,
   *   pack_uv?: boolean,
   *   force_symmetry?: boolean,
   *   bake?: boolean,
   *   part_names?: string[],
   *   // Only OBJ and GLTF honour `export_vertex_colors`.
   *   export_vertex_colors?: boolean,
   *   scale_mode?: 'factor' | 'height' | 'longest_side',
   *   scale_value?: number,
   *   scale_factor?: number,
   *   // Strips root motion from animated models.
   *   animate_in_place?: boolean,
   *   export_orientation?: '+x' | '-x' | '+y' | '-y',
   *   fbx_preset?: 'blender' | '3dsmax' | 'mixamo' | 'bake_scale',
   *   // Only FBX output accepts `texture_packaging`.
   *   texture_packaging?: 'embedded' | 'zip',
   *   [k: string]: any,
   * }} params
   */
  async convertModel(params) {
    if (!params?.input) throw new TypeError('convertModel: `input` is required.');
    if (!params?.format) throw new TypeError('convertModel: `format` is required.');
    if ((params.scale_mode == null) !== (params.scale_value == null)) {
      throw new TypeError('convertModel: `scale_mode` and `scale_value` must be set together.');
    }
    if (params.scale_mode != null && params.scale_factor != null) {
      throw new TypeError('convertModel: `scale_mode` and `scale_factor` are mutually exclusive.');
    }
    const { task_id } = await this.#createTask('/models/convert', params);
    return task_id;
  }

  /**
   * POST /v3/mesh/segment — semantic segmentation of a mesh.
   *
   * `ref_image` is a reference image such as a segmentation mask: a
   * file_token, a URL, or the ID of a segment mask session that finished with
   * a chosen mask. When it is set, `prompt`, `segmentation_granularity` and
   * `split_by_connectivity` (server default `true`) are ignored.
   *
   * `SegmentationMode.COLOR` splits by color region; it requires `prompt` (at
   * most 1024 characters) and cannot be combined with `ref_image`.
   *
   * @param {{
   *   input: string,
   *   model?: string,
   *   segmentation_mode?: 'part' | 'color',
   *   prompt?: string,
   *   segmentation_granularity?: 'simple' | 'balanced' | 'detailed',
   *   split_by_connectivity?: boolean,
   *   ref_image?: string,
   *   [k: string]: any,
   * }} params
   */
  async segmentMesh(params) {
    if (!params?.input) throw new TypeError('segmentMesh: `input` is required.');
    if (params.segmentation_mode === SegmentationMode.COLOR) {
      if (!params.prompt?.trim()) {
        throw new TypeError('segmentMesh: `prompt` is required for SegmentationMode.COLOR.');
      }
      if (params.ref_image != null) {
        throw new TypeError('segmentMesh: `ref_image` cannot be combined with SegmentationMode.COLOR.');
      }
    }
    const { task_id } = await this.#createTask('/mesh/segment', params);
    return task_id;
  }

  /**
   * POST /v3/mesh/smartsegment — segmentation pipeline. Unlike
   * `segmentMesh`, which splits an existing Tripo model, `SegType.IMAGE`
   * first generates the model from an image. The finished task reports the
   * segmented model in `output.seg_model_url`.
   *
   * @param {{
   *   seg_type: 'image' | 'model',
   *   input: string,
   *   granularity?: 'coarse' | 'medium' | 'fine',
   *   hint?: string,
   *   transform?: number[],
   *   [k: string]: any,
   * }} params
   *   `input` is a file_token, URL or task_id: a PNG, JPEG or WebP image for
   *   `SegType.IMAGE`, or a GLB model for `SegType.MODEL`. `hint` names the
   *   parts to look for. `transform` is the column-major 4×4 matrix (16
   *   numbers) to apply to the model; it is required for `SegType.MODEL`,
   *   see `IDENTITY_TRANSFORM`.
   * @returns {Promise<string>} task_id
   */
  async smartSegment(params) {
    const { seg_type, input, transform } = params ?? {};
    if (seg_type !== 'image' && seg_type !== 'model') {
      throw new TypeError(
        `smartSegment: \`seg_type\` must be SegType.IMAGE or SegType.MODEL, got ${JSON.stringify(seg_type)}.`
      );
    }
    if (!input) throw new TypeError('smartSegment: `input` is required.');
    if (seg_type === 'model' && transform == null) {
      throw new TypeError('smartSegment: `transform` is required for SegType.MODEL; use IDENTITY_TRANSFORM if unsure.');
    }
    if (transform != null && !(Array.isArray(transform) && transform.length === 16)) {
      throw new TypeError('smartSegment: `transform` must be an array of 16 numbers.');
    }
    const { task_id } = await this.#createTask('/mesh/smartsegment', {
      ...params,
      transform: transform != null ? [...transform] : undefined,
    });
    return task_id;
  }

  /**
   * POST /v3/mesh/complete — mesh completion / repair.
   * @param {{
   *   input: string,
   *   model?: string,
   *   part_names?: string[],
   *   completion_mode?: 'ai_completion' | 'quick_cap',
   *   [k: string]: any,
   * }} params
   */
  async completeMesh(params) {
    if (!params?.input) throw new TypeError('completeMesh: `input` is required.');
    const { task_id } = await this.#createTask('/mesh/complete', params);
    return task_id;
  }

  /**
   * POST /v3/mesh/decimate — retopology / face-count reduction. Only
   * `DecimateModel.V3_0` and `V4_0` accept `smart_uv`; other models reject
   * the request with code 1004.
   *
   * @param {{
   *   input: string,
   *   model?: string,
   *   face_limit?: number,
   *   quad?: boolean,
   *   bake?: boolean,
   *   part_names?: string[],
   *   smart_uv?: boolean,
   *   [k: string]: any,
   * }} params
   */
  async decimateMesh(params) {
    if (!params?.input) throw new TypeError('decimateMesh: `input` is required.');
    const { task_id } = await this.#createTask('/mesh/decimate', params);
    return task_id;
  }

  /**
   * POST /v3/mesh/uv — re-unwrap UVs, remapping the existing textures,
   * skeleton and animations onto the new layout. The finished task also
   * carries a UV layout preview in `output.uv_render_url`.
   *
   * The input model must not exceed 80,000 equivalent triangles (a quad
   * counts as two). Larger models are accepted at creation time but the
   * task then fails and refunds its credits, so reduce the face count first,
   * e.g. with `decimateMesh`.
   *
   * @param {{
   *   input: string,
   *   model?: string,
   *   bake?: boolean,
   *   export_orientation?: '+x' | '-x' | '+y' | '-y',
   *   compress?: string,
   *   [k: string]: any,
   * }} params
   */
  async meshUV(params) {
    if (!params?.input) throw new TypeError('meshUV: `input` is required.');
    const { task_id } = await this.#createTask('/mesh/uv', params);
    return task_id;
  }

  /**
   * POST /v3/models/import — bring an external model into Tripo. The
   * finished task can be passed as the `input` of the post-processing
   * endpoints, such as `textureModel` or `convertModel`.
   *
   * @param {{ input: string, [k: string]: any }} params
   *   `input` is a file_token or URL of a GLB, GLTF, FBX, OBJ or STL file of
   *   at most 150 MB. Use `uploadLargeFile` for files over 60 MB.
   * @returns {Promise<string>} task_id
   */
  async importModel(params) {
    if (!params?.input) throw new TypeError('importModel: `input` (file_token or URL) is required.');
    const { task_id } = await this.#createTask('/models/import', params);
    return task_id;
  }

  /**
   * POST /v3/mesh/print-autofix — check a model for 3D printing and optionally
   * repair it. The finished task reports its findings in `output.printable`,
   * and a repaired model, if one was needed, in `output.model_url`.
   *
   * @param {{
   *   input: string,
   *   max_size_3d_printer: number,
   *   autofix_3d_printer?: boolean,
   *   model?: string,
   *   [k: string]: any,
   * }} params
   *   `input` is a task_id, file_token or URL; files need a lower-case glb,
   *   fbx, stl, ply, obj, usd or usdz extension. `max_size_3d_printer` is the
   *   intended length of the longest side in millimeters: it only decides
   *   which walls count as thinner than 1 mm, and the model is not resized.
   *   Checking is free; `autofix_3d_printer` is billed only if it produces a
   *   new model.
   * @returns {Promise<string>} task_id
   */
  async printAutofix(params) {
    if (!params?.input) throw new TypeError('printAutofix: `input` is required.');
    if (!(params.max_size_3d_printer > 0)) {
      throw new TypeError('printAutofix: `max_size_3d_printer` (millimeters) must be a positive number.');
    }
    const { task_id } = await this.#createTask('/mesh/print-autofix', params);
    return task_id;
  }

  // ────────────────────────────────── Chat ──────────────────────────────────

  /**
   * GET /v3/openai/models — the models that `createChatCompletion` accepts.
   * @returns {Promise<Array<{ id: string, created: number, owned_by: string }>>}
   */
  async listChatModels() {
    return this.http.request('/openai/models', { openAI: true });
  }

  /**
   * POST /v3/openai/chat/completions — chat with a language model and get the
   * whole reply at once. The server gives up after 60 seconds; use
   * `streamChatCompletion` for long replies.
   *
   * It is billed by tokens, and the credits for `max_completion_tokens`
   * (server default 4096) are reserved up front. Failures are thrown as
   * `TripoChatError`.
   *
   * @param {{ model: string, messages: any[], max_completion_tokens?: number, [k: string]: any }} params
   *   The OpenAI Chat Completions parameters. The server rejects fields it
   *   does not know, including `metadata` and `external_task_id`.
   * @param {{ signal?: AbortSignal }} [options]
   * @returns {Promise<any>} The completion, plus the `task_id` of the Tripo3D task.
   */
  async createChatCompletion(params, options = {}) {
    checkChatParams('createChatCompletion', params);
    const { stream, stream_options, ...json } = params;
    return this.#chat({ json, timeoutMs: CHAT_TIMEOUT_MS, signal: options.signal });
  }

  /**
   * `createChatCompletion` with a streamed reply of up to 300 seconds.
   * Resolves with the assembled completion, including tool calls and usage.
   *
   * @param {{ model: string, messages: any[], max_completion_tokens?: number, [k: string]: any }} params
   * @param {{ onChunk?: (chunk: any) => void, signal?: AbortSignal }} [options]
   *   `onChunk` receives every chunk; its text is
   *   `chunk.choices[0]?.delta.content`. The last chunk has no choices.
   *   Aborting stops the stream, but what was generated is still billed.
   * @returns {Promise<any>}
   */
  async streamChatCompletion(params, options = {}) {
    checkChatParams('streamChatCompletion', params);
    return this.#chat({
      json: { ...params, stream: true, stream_options: { include_usage: true } },
      timeoutMs: CHAT_STREAM_TIMEOUT_MS,
      signal: options.signal,
      onStream: (body) => readChatStream(body, options.onChunk),
    });
  }

  async #chat(options) {
    let taskId;
    const completion = await this.http.request('/openai/chat/completions', {
      ...options,
      method: 'POST',
      openAI: true,
      json: compact(options.json),
      timeoutMs: Math.max(this.http.timeoutMs, options.timeoutMs),
      onHeaders: (headers) => {
        taskId = headers.get('X-Tripo-Task-Id') ?? undefined;
      },
    });
    return { ...completion, task_id: taskId };
  }

  // ──────────────────────── Segment mask sessions ───────────────────────────

  /**
   * POST /v3/mesh/segment-mask/sessions — open a conversation that turns an
   * image and plain-language instructions into a segmentation mask.
   *
   * The server reserves 200 credits and returns the unused part when the
   * session ends, so always end it with `finishSegmentMaskSession`. A session
   * expires 20 minutes after creation.
   *
   * @param {{ image: string, auto_analyze?: boolean, [k: string]: any }} params
   *   `image` is a file_token or URL. Use a square image: masks are square,
   *   and do not line up with the pixels of any other shape. `auto_analyze`
   *   (server default `true`) opens with a suggested split, billed as a turn.
   * @returns {Promise<any>} The session; `session_id` is also a task_id.
   */
  async createSegmentMaskSession(params) {
    if (!params?.image) throw new TypeError('createSegmentMaskSession: `image` is required (url or file_token).');
    return this.http.request('/mesh/segment-mask/sessions', {
      method: 'POST',
      json: compact(params),
      timeoutMs: Math.max(this.http.timeoutMs, SEGMENT_MASK_TIMEOUT_MS),
    });
  }

  /**
   * GET /v3/mesh/segment-mask/sessions/{session_id} — every mask version and
   * message so far.
   * @param {string} sessionId
   */
  async getSegmentMaskSession(sessionId) {
    if (!sessionId) throw new TypeError('getSegmentMaskSession: `sessionId` is required.');
    return this.http.request(segmentMaskPath(sessionId));
  }

  /**
   * POST /v3/mesh/segment-mask/sessions/{session_id}/messages — send an
   * instruction of at most 4,000 characters and wait for the answer. Drawing
   * a mask usually takes 30 to 90 seconds, so the request may run for 5
   * minutes even if the client `timeoutMs` is shorter.
   *
   * A session handles one message at a time and rejects others meanwhile. If
   * the call fails with an `indeterminate` error, look the outcome up with
   * `getSegmentMaskSession` before sending the message again.
   *
   * @param {string} sessionId
   * @param {string} content
   * @param {{ onProgress?: (assistantReply: string) => void, signal?: AbortSignal }} [options]
   *   `onProgress` streams the response and receives the assistant's interim
   *   text while the mask is being drawn.
   * @returns {Promise<any>} See `SegmentMaskReplyType` for its `type`.
   */
  async sendSegmentMaskMessage(sessionId, content, options = {}) {
    if (!sessionId) throw new TypeError('sendSegmentMaskMessage: `sessionId` is required.');
    if (!content?.trim()) throw new TypeError('sendSegmentMaskMessage: `content` is required.');
    const { onProgress, signal } = options;
    return this.http.request(segmentMaskPath(sessionId, '/messages'), {
      method: 'POST',
      json: onProgress ? { content, stream: true } : { content },
      timeoutMs: Math.max(this.http.timeoutMs, SEGMENT_MASK_TIMEOUT_MS),
      signal,
      onStream: onProgress && ((body) => readSegmentMaskStream(body, onProgress)),
    });
  }

  /**
   * POST /v3/mesh/segment-mask/sessions/{session_id}/finish — end the session
   * and settle its cost: 15 credits per mask plus 4 per turn, at most 200.
   * Calling it again returns the same result.
   *
   * @param {string} sessionId
   * @param {{ mask_version?: number | null }} [options]
   *   `mask_version` chooses the mask to keep. Leave it out, or pass `null`,
   *   to end the session without one, which cannot be undone.
   */
  async finishSegmentMaskSession(sessionId, options = {}) {
    if (!sessionId) throw new TypeError('finishSegmentMaskSession: `sessionId` is required.');
    const version = options.mask_version;
    // An undefined version is most likely read from a reply without a mask;
    // sending it would silently discard the session's masks.
    if ('mask_version' in options && version !== null && !(Number.isInteger(version) && version > 0)) {
      throw new TypeError(`finishSegmentMaskSession: \`mask_version\` must be a positive integer or null, got ${version}.`);
    }
    return this.http.request(segmentMaskPath(sessionId, '/finish'), {
      method: 'POST',
      json: version != null ? { mask_version: version } : {},
      idempotent: true,
    });
  }

  // ─────────────────────────── Animation ────────────────────────────────────

  /**
   * POST /v3/animations/rig-check
   * Determines if a generated model can be rigged, and (if so) the recommended
   * skeleton type.
   *
   * @param {{ input: string, [k: string]: any }} params
   */
  async rigCheck(params) {
    if (!params?.input) throw new TypeError('rigCheck: `input` (source task_id) is required.');
    const { task_id } = await this.#createTask('/animations/rig-check', params);
    return task_id;
  }

  /**
   * POST /v3/animations/rig — attach a skeleton to a model.
   *
   * `model` defaults to `RigModel.V3_0` when unset: the API currently
   * rejects rig requests that omit it.
   *
   * @param {{
   *   input: string,
   *   model?: string,
   *   rig_type?: string,
   *   spec?: 'mixamo' | 'tripo' | 'actorcore' | 'unity' | 'unreal' | 'vrm',
   *   out_format?: 'glb' | 'fbx',
   *   [k: string]: any,
   * }} params
   */
  async rigModel(params) {
    if (!params?.input) throw new TypeError('rigModel: `input` (source task_id) is required.');
    const { task_id } = await this.#createTask('/animations/rig', {
      ...params,
      model: params.model ?? RigModel.V3_0,
    });
    return task_id;
  }

  /**
   * POST /v3/animations/retarget — apply preset animations to a rigged model.
   *
   * Accepts either `animation` (single preset) or `animations` (up to 5).
   *
   * @param {{
   *   input: string,
   *   animation?: string,
   *   animations?: string[],
   *   out_format?: 'glb' | 'fbx',
   *   bake_animation?: boolean,
   *   export_with_geometry?: boolean,
   *   animate_in_place?: boolean,
   *   [k: string]: any,
   * }} params
   */
  async retargetAnimation(params) {
    if (!params?.input) throw new TypeError('retargetAnimation: `input` (rigged task_id) is required.');
    if (!params.animation && (!params.animations || params.animations.length === 0)) {
      throw new TypeError('retargetAnimation: provide `animation` or a non-empty `animations` array.');
    }
    if (params.animations && params.animations.length > 5) {
      throw new RangeError('retargetAnimation: at most 5 animations per call.');
    }
    const { task_id } = await this.#createTask('/animations/retarget', params);
    return task_id;
  }

  // ─────────────────────── Convenience workflows ────────────────────────────

  /**
   * Convenience: create a task via any of the above endpoints, then wait
   * for its terminal state.
   *
   * @param {(params: any) => Promise<string>} createFn  — bound method (e.g. `client.textToModel`)
   * @param {any} params
   * @param {Parameters<TripoClient['waitForTask']>[1]} [waitOptions]
   * @returns {Promise<import('./types.js').Task>}
   */
  async run(createFn, params, waitOptions) {
    const taskId = await createFn.call(this, params);
    return this.waitForTask(taskId, waitOptions);
  }

  /**
   * Download the primary model URL of a completed task to a Buffer/Blob.
   * Returns `null` when the task has no model output, and throws a
   * `TripoError` when its files have expired: the server deletes them about
   * 7 days after creation, while the task itself still reports `success`.
   *
   * @param {import('./types.js').Task} task
   * @returns {Promise<{ url: string, contentType: string | null, data: ArrayBuffer } | null>}
   */
  async downloadModel(task) {
    const url = extractModelUrl(task);
    if (!url) {
      if (task?.files_expired === true) {
        throw new TripoError(
          `downloadModel: the output files of task ${task.task_id} have expired and were deleted by the server.`
        );
      }
      return null;
    }
    const res = await this.http.external(url, { timeoutMs: this.http.timeoutMs, retries: 1 });
    if (!res.ok) {
      const body = await res.text().catch(() => '');
      throw new Error(`Download failed: HTTP ${res.status} ${res.statusText}${body ? ` — ${body}` : ''}`);
    }
    const buf = await res.arrayBuffer();
    return { url, contentType: res.headers.get('Content-Type'), data: buf };
  }

  // ────────────────────────────── Internals ─────────────────────────────────

  async #createTask(path, params) {
    const payload = compact(params ?? {});
    return this.http.request(path, { method: 'POST', json: payload });
  }
}

function checkChatParams(method, params) {
  if (!params?.model) throw new TypeError(`${method}: \`model\` is required (see listChatModels).`);
  if (!Array.isArray(params.messages) || params.messages.length === 0) {
    throw new TypeError(`${method}: \`messages\` must be a non-empty array.`);
  }
}

function segmentMaskPath(sessionId, suffix = '') {
  return `/mesh/segment-mask/sessions/${encodeURIComponent(sessionId)}${suffix}`;
}

function normalizeTexturePrompt(prompt) {
  const { text, image, images, style_image, ...rest } = prompt;
  const kinds = [text, image, images].filter((v) => v != null && v !== '').length;
  if (kinds > 1) {
    throw new TypeError('textureModel: `texture_prompt.text`, `image` and `images` are mutually exclusive.');
  }
  if (style_image != null && !text) {
    throw new TypeError('textureModel: `texture_prompt.style_image` requires `text`.');
  }
  return compact({
    ...rest,
    text: text || undefined,
    image: image != null ? toFileDescriptor(image) : undefined,
    images: images != null ? toViewList(images, 'textureModel: `texture_prompt.images`') : undefined,
    style_image: style_image != null ? toFileDescriptor(style_image) : undefined,
  });
}

function extractModelUrl(task) {
  const out = task?.output ?? {};
  return (
    out.model_url ??
    out.model ??
    out.pbr_model ??
    out.base_model ??
    (Array.isArray(out.model_urls) ? out.model_urls[0] : undefined) ??
    out.seg_model_url ??
    null
  );
}

function normalizeFormat(format) {
  if (typeof format !== 'string') return '';
  return format.trim().replace(/^\./, '').toLowerCase();
}

function readEnv(name) {
  if (typeof process !== 'undefined' && process?.env) return process.env[name];
  return undefined;
}

async function coerceToBlob(file, contentType) {
  const type = contentType ?? 'application/octet-stream';
  if (typeof Blob !== 'undefined' && file instanceof Blob) return file;
  if (file instanceof ArrayBuffer) return new Blob([file], { type });
  if (file && typeof file === 'object' && ArrayBuffer.isView(file)) {
    return new Blob([file], { type });
  }
  if (file && typeof file[Symbol.asyncIterator] === 'function') {
    const chunks = [];
    for await (const chunk of /** @type {AsyncIterable<any>} */ (file)) {
      chunks.push(chunk instanceof Uint8Array ? chunk : new Uint8Array(chunk));
    }
    return new Blob(chunks, { type });
  }
  throw new TypeError('uploadFile: unsupported file input. Expected Blob, ArrayBuffer, Uint8Array, or async iterable.');
}

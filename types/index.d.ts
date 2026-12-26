/**
 * Type definitions for `@vastai/tripo-sdk`.
 *
 * These types mirror the JSDoc annotations in `src/` and expose them to
 * TypeScript / IDEs. They are intentionally permissive (`[key: string]: any`
 * on option bags) so new API parameters can be passed through without an SDK
 * upgrade.
 */

// ─── Enums / constants ──────────────────────────────────────────────────────

export const DEFAULT_BASE_URL: string;

export type TaskStatusValue =
  | 'queued'
  | 'running'
  | 'success'
  | 'failed'
  | 'cancelled'
  | 'unknown'
  | 'banned'
  | 'expired';

export const TaskStatus: {
  readonly QUEUED: 'queued';
  readonly RUNNING: 'running';
  readonly SUCCESS: 'success';
  readonly FAILED: 'failed';
  readonly CANCELLED: 'cancelled';
  readonly UNKNOWN: 'unknown';
  readonly BANNED: 'banned';
  readonly EXPIRED: 'expired';
};

export const TERMINAL_STATUSES: ReadonlyArray<TaskStatusValue>;

export const Animation: {
  readonly IDLE: 'preset:idle';
  readonly WALK: 'preset:walk';
  readonly RUN: 'preset:run';
  readonly DIVE: 'preset:dive';
  readonly CLIMB: 'preset:climb';
  readonly JUMP: 'preset:jump';
  readonly SLASH: 'preset:slash';
  readonly SHOOT: 'preset:shoot';
  readonly HURT: 'preset:hurt';
  readonly FALL: 'preset:fall';
  readonly TURN: 'preset:turn';
  readonly QUADRUPED_WALK: 'preset:quadruped:walk';
  readonly HEXAPOD_WALK: 'preset:hexapod:walk';
  readonly OCTOPOD_WALK: 'preset:octopod:walk';
  readonly SERPENTINE_MARCH: 'preset:serpentine:march';
  readonly AQUATIC_MARCH: 'preset:aquatic:march';
};

export const RigType: {
  readonly BIPED: 'biped';
  readonly QUADRUPED: 'quadruped';
  readonly HEXAPOD: 'hexapod';
  readonly OCTOPOD: 'octopod';
  readonly AVIAN: 'avian';
  readonly SERPENTINE: 'serpentine';
  readonly AQUATIC: 'aquatic';
  readonly OTHERS: 'others';
};

/**
 * Only honoured for `RigType.BIPED`. `ACTORCORE`, `UNITY`, `UNREAL` and
 * `VRM` require `RigModel.V3_0`.
 */
export const RigSpec: {
  readonly MIXAMO: 'mixamo';
  readonly TRIPO: 'tripo';
  readonly ACTORCORE: 'actorcore';
  readonly UNITY: 'unity';
  readonly UNREAL: 'unreal';
  readonly VRM: 'vrm';
};

/**
 * `model` values for `rigModel`. `V1_0` rigs bipeds only; `V2_5` and `V3_0`
 * rig every `RigType`, and only `V3_0` accepts `RigType.OTHERS`.
 */
export const RigModel: {
  readonly V1_0: 'v1.0-20240301';
  readonly V2_5: 'v2.5-20260210';
  readonly V3_0: 'v3.0-20260909';
};

/**
 * Texture models, selectable via `texture_version` on the 3D generation
 * endpoints and via `model` on `textureModel`. The server defaults to `V3_5`.
 */
export const TextureVersion: {
  readonly V3_5: 'v3.5-20260815';
  /** Must be requested explicitly; only supports `TextureQuality.STANDARD`. */
  readonly S1_0: 'S-v1.0-20261209';
  /** Still accepted, but the server runs it as `V3_5`. */
  readonly V3_0: 'v3.0-20250812';
  /** @deprecated Retired by Tripo3D on 2026-12-01; requests fail with code 2015. */
  readonly V2_5: 'v2.5-20250123';
};

/** `model` values for `decimateMesh`; the server defaults to `V2_0`. */
export const DecimateModel: {
  readonly V1_0: 'v1.0';
  readonly V2_0: 'v2.0';
  readonly V3_0: 'v3.0';
  /** Raises the quad `face_limit` ceiling to 25,000. */
  readonly V4_0: 'v4.0';
};

/** `model` values for `segmentMesh`; the server defaults to `V2`. */
export const SegmentModel: {
  /** @deprecated Retired by Tripo3D on 2026-12-01; requests fail with code 2015. */
  readonly V1: 'v1.0-20250506';
  readonly V2: 'v2.0-20260430';
};

export const SegmentationGranularity: {
  readonly SIMPLE: 'simple';
  readonly BALANCED: 'balanced';
  readonly DETAILED: 'detailed';
};

/** `segmentation_mode` values for `segmentMesh`; the server defaults to `PART` and ignores unknown values. */
export const SegmentationMode: {
  readonly PART: 'part';
  /** Splits by color region; requires `prompt` and excludes `ref_image`. */
  readonly COLOR: 'color';
};

/** `seg_type` values for `smartSegment`. */
export const SegType: {
  /** Generates a model from a PNG, JPEG or WebP image and segments it. */
  readonly IMAGE: 'image';
  /** Segments an existing GLB model; requires `transform`. */
  readonly MODEL: 'model';
};

/** `granularity` values for `smartSegment`; the server defaults to `MEDIUM`. */
export const SmartSegmentGranularity: {
  readonly COARSE: 'coarse';
  readonly MEDIUM: 'medium';
  readonly FINE: 'fine';
};

export const CompletionMode: {
  /** Fills missing regions with generated geometry (default). */
  readonly AI_COMPLETION: 'ai_completion';
  /** Closes open boundaries without AI generation. */
  readonly QUICK_CAP: 'quick_cap';
};

export const FbxPreset: {
  readonly BLENDER: 'blender';
  readonly MAX_3DS: '3dsmax';
  readonly MIXAMO: 'mixamo';
  /** Bakes the scale transform into the geometry instead of the node transform. */
  readonly BAKE_SCALE: 'bake_scale';
};

/** `scale_mode` values for `convertModel`. OBJ output only supports `FACTOR`. */
export const ScaleMode: {
  /** Multiplies the model size by `scale_value`. */
  readonly FACTOR: 'factor';
  /** Makes the model `scale_value` meters tall. */
  readonly HEIGHT: 'height';
  /** Makes the longest side `scale_value` meters long. */
  readonly LONGEST_SIDE: 'longest_side';
};

/** `texture_packaging` values for `convertModel`, accepted for FBX output only. */
export const TexturePackaging: {
  /** Stores the textures inside the .fbx (default). */
  readonly EMBEDDED: 'embedded';
  /** Returns a .zip with the .fbx and its texture folder, which must stay side by side. */
  readonly ZIP: 'zip';
};

/** `kind` values for `imageToDepth`; the server defaults to `GRAY`. */
export const DepthKind: {
  readonly GRAY: 'gray';
  readonly COLOR: 'color';
};

/** `type` values of a `SegmentMaskReply`. */
export const SegmentMaskReplyType: {
  /** A text answer without a mask. */
  readonly REPLY: 'reply';
  /** A new mask version. */
  readonly MASK: 'mask';
  /** Drawing the mask failed; send the message again to retry. */
  readonly MASK_FAILED: 'mask_failed';
  /** The session used up its masks or turns; the server has finished it and chosen the latest mask. */
  readonly LIMIT_REACHED: 'limit_reached';
};

/** The most task IDs `listTasks` accepts per call. */
export const MAX_LIST_TASKS: 100;

/** The most records `getUsage` returns per call. */
export const MAX_USAGE_LIMIT: 200;

/** The column-major 4×4 identity matrix, a `smartSegment` `transform` that changes nothing. */
export const IDENTITY_TRANSFORM: readonly number[];

export const ModelVersion: {
  /**
   * The flagship H series model. It accepts `upscale` and up to 2,000,000
   * triangles (5,000,000 with detailed geometry), but rejects `quad` and
   * `smart_low_poly`.
   */
  readonly H3_5: 'v3.5-20261108';
  readonly H3_1: 'v3.1-20260211';
  readonly H3_0: 'v3.0-20250812';
  /** @deprecated Retired by Tripo3D on 2026-12-01; requests fail with code 2015. */
  readonly H2_5: 'v2.5-20250123';
  readonly P1: 'P1-20260311';
  readonly P2: 'P2-20260801';
};

export const ImageModel: {
  /** The text-to-image default; image-to-image rejects it. */
  readonly SEEDREAM_V4: 'seedream_v4';
  readonly SEEDREAM_V5: 'seedream_v5';
  readonly BANANA: 'banana';
  readonly BANANA_PRO: 'banana_pro';
  readonly BANANA2: 'banana2';
  readonly CHAT_IMAGE_2: 'chat_image_2';
  readonly CHAT_IMAGE_2_5_FLARE: 'chat_image_2.5_flare';
  readonly CHAT_IMAGE_2_5_SUNBURST: 'chat_image_2.5_sunburst';
};

export const ImageQuality: {
  readonly LOW: 'low';
  readonly MEDIUM: 'medium';
  readonly HIGH: 'high';
  readonly XHIGH: 'xhigh';
  readonly MAX: 'max';
};

export const ImageBackground: {
  readonly AUTO: 'auto';
  readonly OPAQUE: 'opaque';
  readonly TRANSPARENT: 'transparent';
};

export const ImageFormat: {
  readonly PNG: 'png';
  readonly JPEG: 'jpeg';
};

export const AspectRatio: {
  readonly '1:1': '1:1';
  readonly '2:3': '2:3';
  readonly '3:2': '3:2';
  readonly '3:4': '3:4';
  readonly '4:3': '4:3';
  readonly '4:5': '4:5';
  readonly '5:4': '5:4';
  readonly '9:16': '9:16';
  readonly '16:9': '16:9';
  readonly '21:9': '21:9';
  readonly '1:8': '1:8';
  readonly '1:4': '1:4';
  readonly '4:1': '4:1';
  readonly '8:1': '8:1';
};

export const ImageTemplate: {
  readonly ASSET_EXTRACTION: 'asset_extraction';
  readonly CHARACTER_COMPLETION: 'character_completion';
  readonly T_POSE: 't_pose';
  readonly VARIANTS: 'variants';
  readonly FIGURE: 'figure';
  readonly ENHANCE_3D: '3d_enhance';
};

export const ExportOrientation: {
  readonly PLUS_X: '+x';
  readonly MINUS_X: '-x';
  readonly PLUS_Y: '+y';
  readonly MINUS_Y: '-y';
};

export const TextureQuality: {
  /** Runs on `TextureVersion.V3_5`. */
  readonly FAST: 'fast';
  readonly STANDARD: 'standard';
  readonly DETAILED: 'detailed';
  readonly EXTREME: 'extreme';
};

export const GeometryQuality: {
  readonly STANDARD: 'standard';
  readonly DETAILED: 'detailed';
};

export const TextureAlignment: {
  readonly ORIGINAL_IMAGE: 'original_image';
  readonly GEOMETRY: 'geometry';
};

export const Orientation: {
  readonly DEFAULT: 'default';
  readonly ALIGN_IMAGE: 'align_image';
};

export const View: {
  readonly FRONT: 'front';
  readonly LEFT: 'left';
  readonly BACK: 'back';
  readonly RIGHT: 'right';
};

export type ImageModelValue = (typeof ImageModel)[keyof typeof ImageModel];
export type ImageQualityValue = (typeof ImageQuality)[keyof typeof ImageQuality];
export type ImageBackgroundValue = (typeof ImageBackground)[keyof typeof ImageBackground];
export type ImageFormatValue = (typeof ImageFormat)[keyof typeof ImageFormat];
export type AspectRatioValue = (typeof AspectRatio)[keyof typeof AspectRatio];
export type ImageTemplateValue = (typeof ImageTemplate)[keyof typeof ImageTemplate];
export type ExportOrientationValue = (typeof ExportOrientation)[keyof typeof ExportOrientation];
export type ViewValue = (typeof View)[keyof typeof View];
export type TextureQualityValue = (typeof TextureQuality)[keyof typeof TextureQuality];
export type RigSpecValue = (typeof RigSpec)[keyof typeof RigSpec];

/**
 * 2 to 4 images keyed by angle, e.g. `{ front: 'file_a', back: 'https://…' }`.
 * The front view is required. An array of single-key objects such as
 * `[{ front: 'file_a' }, { back: 'file_b' }]` is accepted too.
 */
export type ViewImages =
  | Partial<Record<ViewValue, FileInput | null>>
  | Array<Partial<Record<ViewValue, FileInput>>>;

export const OutputFormat: {
  readonly GLTF: 'GLTF';
  readonly GLB: 'GLB';
  readonly USDZ: 'USDZ';
  readonly FBX: 'FBX';
  readonly OBJ: 'OBJ';
  readonly STL: 'STL';
  readonly THREEMF: '3MF';
};

export const TextureFormat: {
  readonly BMP: 'BMP';
  readonly DPX: 'DPX';
  readonly HDR: 'HDR';
  readonly JPEG: 'JPEG';
  readonly OPEN_EXR: 'OPEN_EXR';
  readonly PNG: 'PNG';
  readonly TARGA: 'TARGA';
  readonly TIFF: 'TIFF';
  readonly WEBP: 'WEBP';
};

// ─── Common types ───────────────────────────────────────────────────────────

export interface FileDescriptor {
  file_token?: string;
  url?: string;
  object?: { bucket: string; key: string };
  type?: string;
}

/**
 * Anything that can be passed as an image or model reference. A bare
 * string is forwarded untouched so the server can infer whether it is a
 * public URL, a `file_token`, or the `task_id` of an earlier task whose
 * output should be reused.
 */
export type FileInput = string | FileDescriptor;

/** A single per-view edit instruction for `editMultiview`. */
export interface MultiviewPrompt {
  prompt: string;
  view: ViewValue;
}

export interface TaskOutput {
  model?: string;
  model_url?: string;
  model_urls?: string[];
  base_model?: string;
  pbr_model?: string;
  rendered_image?: string;
  rendered_image_url?: string;
  /**
   * Output of the text-to-image and image-to-image endpoints. The 3D
   * generation endpoints also populate it with the reference image they
   * synthesised internally.
   */
  generated_image_url?: string;
  /** UV layout preview image produced by `meshUV`. */
  uv_render_url?: string;
  /** Segmented model produced by `smartSegment`. */
  seg_model_url?: string;
  /** Segmentation mask produced by `smartSegment` or chosen in a segment mask session. */
  mask_url?: string;
  /** Version of the mask chosen in a segment mask session. */
  mask_version?: number;
  /** Depth map produced by `imageToDepth`. */
  depth_image_url?: string;
  /** Verdict of `printAutofix`. */
  printable?: Printable;
  /**
   * How an external model was normalized on import:
   * `normalized = original × normalize_scale + normalize_translation`.
   */
  normalize_scale?: number;
  normalize_translation?: [number, number, number];
  /** Comma-separated part list detected by `smartSegment`. */
  prompt?: string;
  /** IDs of the segmentation and generation tasks `smartSegment` ran internally. */
  seg_task_id?: string;
  model_task_id?: string;
  riggable?: boolean;
  rig_type?: string;
  [key: string]: any;
}

/** How suitable a model is for 3D printing. */
export interface Printable {
  /** True when every part is closed. */
  watertight: boolean;
  /** Number of non-manifold vertices and edges. */
  non_manifold: number;
  /** Share of the surface thinner than 1 mm, from 0 to 1, or -1 when the model is not watertight. */
  thinwall_ratio: number;
}

/** Your own labels for a task, returned with the task, its webhooks and `getUsageHistory`. */
export interface TaskLabels {
  /**
   * Up to 16 pairs. Keys are at most 40 lower-case letters, digits or
   * underscores and start with a letter; values are 1 to 128 characters
   * without `@`.
   */
  metadata?: Record<string, string>;
  /** 1 to 64 letters, digits or any of `_.:-`. */
  external_task_id?: string;
}

export interface Task extends TaskLabels {
  task_id: string;
  type: string;
  status: TaskStatusValue;
  progress?: number;
  input?: Record<string, any>;
  output?: TaskOutput;
  /**
   * Credits consumed, a decimal with up to two places (e.g. 48.00). Parse
   * it as a float — integer parsing truncates fractional credits.
   */
  credits_consumed?: number;
  /** The same charge as a decimal string in `currency`, e.g. `'2.80'` and `'CNY'`. */
  cost_amount?: string;
  currency?: string;
  /** ISO 8601 creation time. */
  created_at?: string;
  /** ISO 8601 completion time; absent until the task reaches a terminal status. */
  completed_at?: string;
  running_left_time?: number;
  queuing_num?: number;
  error_code?: number;
  error_message?: string;
  /**
   * True once the server has deleted the output files, about 7 days after
   * creation. `status` stays `'success'` but `output` is absent.
   */
  files_expired?: boolean;
  /** ISO 8601 time the output files are deleted. */
  files_expire_at?: string;
  [key: string]: any;
}

export interface Balance {
  balance: number;
  frozen?: number;
  /** `balance` and `frozen` as decimal strings in `currency`, e.g. `'700.00'` and `'CNY'`. */
  balance_amount?: string;
  frozen_amount?: string;
  currency?: string;
  [key: string]: any;
}

/** One entry of `getUsage`. */
export interface UsageRecord {
  task_id: string;
  /** Task type, e.g. `'image_to_model'` or `'animate_rig'`. */
  type: string;
  status: TaskStatusValue;
  /** Credits consumed, a decimal with up to two places. */
  credits_consumed: number;
  /** The same charge as a decimal string in `currency`. */
  cost_amount?: string;
  currency?: string;
  /** ISO 8601 creation time. */
  created_at: string;
  [key: string]: any;
}

export interface UsageHistoryOptions {
  /** Start of the window, inclusive. Strings are RFC 3339 with a UTC offset. */
  start_time: string | Date;
  /** End of the window, exclusive, at most 31 days after `start_time`. */
  end_time: string | Date;
  /** 1 to 100; the server defaults to 100. */
  page_size?: number;
  /** `next_cursor` of the previous page. Keep the window unchanged while paging. */
  cursor?: string | null;
}

/** One successful task of a `UsageHistoryPage`. */
export interface UsageHistoryRecord extends TaskLabels {
  task_id: string;
  type: string;
  /** Absent for task types without a model version. */
  model_version?: string;
  status: TaskStatusValue;
  created_at: string;
  completed_at?: string;
  credits_consumed: number;
  /** The same charge as a decimal string in `currency`. */
  cost_amount: string;
  currency: string;
  [key: string]: any;
}

export interface UsageHistoryPage {
  items: UsageHistoryRecord[];
  has_more: boolean;
  /** Null on the last page. */
  next_cursor: string | null;
}

/** `code` values of a `TripoChatError`. */
export const ChatErrorCode: {
  readonly MODEL_NOT_FOUND: 'model_not_found';
  /** The balance does not cover the credits reserved; a lower `max_completion_tokens` reserves less. */
  readonly INSUFFICIENT_QUOTA: 'insufficient_quota';
  readonly RATE_LIMIT: 'rate_limit_exceeded';
  readonly CONTENT_POLICY: 'content_policy_violation';
  /** The model provider failed; the request is refunded in full. */
  readonly UPSTREAM: 'upstream_error';
  readonly UPSTREAM_TIMEOUT: 'upstream_timeout';
};

/** One entry of `listChatModels`. */
export interface ChatModel {
  id: string;
  created: number;
  /** The vendor, such as `'openai'` or `'anthropic'`. */
  owned_by: string;
  [key: string]: any;
}

export type ChatContentPart =
  | { type: 'text'; text: string }
  /** `url` is a public URL or a `data:image/...;base64,` URI, not a file_token. */
  | { type: 'image_url'; image_url: { url: string; detail?: 'auto' | 'low' | 'high' } }
  /** `file_data` has the form `data:application/pdf;base64,...`. Not every model reads files. */
  | { type: 'file'; file: { file_data: string; filename?: string } };

export interface ChatToolCall {
  id: string;
  type: 'function';
  /** `arguments` is JSON text written by the model; it may be invalid. */
  function: { name: string; arguments: string };
}

/** The assistant's message of a `ChatCompletion`; append it as it is to continue. */
export interface ChatAssistantMessage {
  role: 'assistant';
  content: string | null;
  /** The reasoning some models return next to the reply. */
  reasoning_content?: string;
  tool_calls?: ChatToolCall[];
  [key: string]: any;
}

export type ChatMessage =
  | { role: 'system'; content: string | ChatContentPart[] }
  | { role: 'user'; content: string | ChatContentPart[] }
  | { role: 'tool'; tool_call_id: string; content: string | ChatContentPart[] }
  | ChatAssistantMessage;

export interface ChatCompletionParams {
  /** An ID from `listChatModels`. */
  model: string;
  messages: ChatMessage[];
  /**
   * Limits the output, reasoning included. The server defaults to 4096 and
   * reserves the credits for all of it up front.
   */
  max_completion_tokens?: number;
  /** Such as `'low'`, `'medium'` or `'high'`; only affects reasoning models. */
  reasoning_effort?: string;
  tools?: Array<{ type: 'function'; function: { name: string; description?: string; parameters?: object } }>;
  tool_choice?: 'auto' | 'none' | 'required' | { type: 'function'; function: { name: string } };
  /** For example `{ type: 'json_object' }`. */
  response_format?: { type: string; [key: string]: any };
  temperature?: number;
  top_p?: number;
  presence_penalty?: number;
  frequency_penalty?: number;
  stop?: string | string[];
  seed?: number;
  logit_bias?: Record<string, number>;
  user?: string;
  [key: string]: any;
}

/** The tokens that are billed. */
export interface ChatUsage {
  prompt_tokens: number;
  completion_tokens: number;
  total_tokens: number;
  prompt_tokens_details?: { cached_tokens?: number; cache_write_tokens?: number; [key: string]: any };
  completion_tokens_details?: { reasoning_tokens?: number; [key: string]: any };
}

export interface ChatCompletion {
  /** Assigned by the model provider. */
  id: string;
  /** The Tripo3D task, which `getTask` and the usage records know. */
  task_id?: string;
  created: number;
  model: string;
  /** Always one choice. */
  choices: Array<{
    index: number;
    message: ChatAssistantMessage;
    /** `'stop'`, `'length'`, `'tool_calls'` or `'content_filter'`. */
    finish_reason: string | null;
    [key: string]: any;
  }>;
  usage: ChatUsage;
  [key: string]: any;
}

/** One event of a streamed reply. */
export interface ChatChunk {
  id: string;
  created: number;
  model: string;
  /** Empty in the last chunk, which carries `usage`. */
  choices: Array<{
    index: number;
    delta: {
      role?: string;
      content?: string | null;
      reasoning_content?: string | null;
      tool_calls?: Array<{ index: number; id?: string; function?: { name?: string; arguments?: string } }>;
      [key: string]: any;
    };
    finish_reason?: string | null;
  }>;
  usage?: ChatUsage | null;
  [key: string]: any;
}

/** A conversation that produces segmentation masks. */
export interface SegmentMaskSession {
  /**
   * Also a task_id. Once the session has finished with a chosen mask, it can
   * be used as the `ref_image` of `segmentMesh`.
   */
  session_id: string;
  /** `'ready'` has no mask yet, `'awaiting_confirm'` has at least one. */
  status: 'ready' | 'awaiting_confirm' | 'closed';
  turn_count: number;
  max_turns: number;
  max_masks: number;
  /** The chosen mask, or null if there is none (yet). */
  final_mask_version: number | null;
  /** ISO 8601. A session still open at this time fails and is billed for what it used. */
  expires_at: string;
  created_at: string;
  /** `mask_url` is a PNG that fills each part with its own color; `prompt` lists the part labels. */
  masks: Array<{ version: number; mask_url: string; prompt: string; created_at: string }>;
  messages: Array<{ role: 'user' | 'assistant'; content: string; created_at: string }>;
  [key: string]: any;
}

/** The answer to `sendSegmentMaskMessage`, told apart by `type`; see `SegmentMaskReplyType`. */
export type SegmentMaskReply =
  | { type: 'reply' | 'mask_failed'; assistant_reply: string }
  | { type: 'mask'; assistant_reply: string; mask_version: number; mask_url: string }
  | (SegmentMaskResult & {
      type: 'limit_reached';
      assistant_reply?: string;
      limit_reason: 'max_masks' | 'max_turns';
    });

/** The settlement of a finished segment mask session. */
export interface SegmentMaskResult {
  session_id: string;
  /** `'success'` when a mask was chosen, `'cancelled'` otherwise. */
  task_status: TaskStatusValue;
  mask_version?: number;
  mask_url?: string;
  /** Billed number of masks. */
  masks: number;
  /** Billed number of turns. */
  llm_turns: number;
  charged_credits: number;
}

export interface PresignedUpload {
  /** Storage URL to PUT the file to, without the API key. */
  presigned_url: string;
  file_token: string;
  /**
   * Expiry in seconds as reported by the server. It currently does not match
   * the signature's real lifetime, so upload right away.
   */
  expires_in: number;
  [key: string]: any;
}

// ─── Errors ─────────────────────────────────────────────────────────────────

export class TripoError extends Error {}

export class TripoRequestError extends TripoError {
  status?: number;
  statusText?: string;
  body?: unknown;
  /**
   * True when the request may have been processed by the server despite the
   * failure, so the SDK deliberately did not retry it. Resubmitting a billed
   * task-creation request in this state risks being charged twice; reconcile
   * against `listTasks()` first.
   */
  indeterminate: boolean;
}

export class TripoAPIError extends TripoError {
  code: number;
  suggestion?: string;
  status?: number;
  /** Identifies the failed request; quote it when contacting Tripo3D support. */
  requestId?: string;
}

/** An error reported by the chat endpoints. */
export class TripoChatError extends TripoError {
  /** See `ChatErrorCode`. Some errors carry only a `type`. */
  code?: string;
  type?: string;
  /** The rejected request field, if any. */
  param?: string;
  /** 200 when the model failed after streaming had started. */
  status?: number;
  requestId?: string;
}

export class TripoTaskError extends TripoError {
  task: Task;
  status: TaskStatusValue;
  errorCode?: number;
  errorMessage?: string;
}

export class TripoTimeoutError extends TripoError {
  taskId: string;
  timeoutMs: number;
}

/** A webhook delivery failed signature verification; respond with an HTTP 4xx. */
export class TripoWebhookSignatureError extends TripoError {}

// ─── Client options ─────────────────────────────────────────────────────────

export interface TripoClientOptions {
  apiKey?: string;
  baseUrl?: string;
  fetch?: typeof globalThis.fetch;
  timeoutMs?: number;
  retries?: number;
  userAgent?: string;
  defaultHeaders?: Record<string, string>;
}

export interface WaitForTaskOptions {
  pollingIntervalMs?: number;
  timeoutMs?: number;
  signal?: AbortSignal;
  onProgress?: (task: Task) => void;
  throwOnFailure?: boolean;
}

/** Result of `listTasks`. */
export interface TaskList {
  /** Snapshots of the tasks the server found, keyed by task_id. */
  tasks: Record<string, Task>;
  /** Requested IDs the server could not find: unknown, expired, or created with a different API key. */
  missed: string[];
}

// ─── Generation param bags ──────────────────────────────────────────────────

/** Texture-model options shared by the 3D generation endpoints. */
export interface TextureVersionParams extends TaskLabels {
  /** See `TextureVersion`; the server defaults to `TextureVersion.V3_5`. */
  texture_version?: string;
  /**
   * Removes baked-in lighting from the texture. The server defaults to
   * `true` when `TextureVersion.V3_5` or `S1_0` is requested explicitly, and
   * to `false` otherwise.
   */
  delight?: boolean;
}

export interface TextToModelParams extends TextureVersionParams {
  prompt: string;
  /**
   * See `ModelVersion`. Defaults to `ModelVersion.H3_1` when unset: the API
   * currently rejects generation requests that omit it.
   */
  model?: string;
  negative_prompt?: string;
  image_seed?: number;
  model_seed?: number;
  texture_seed?: number;
  texture?: boolean;
  pbr?: boolean;
  texture_quality?: TextureQualityValue;
  geometry_quality?: 'standard' | 'detailed';
  face_limit?: number;
  auto_size?: boolean;
  /**
   * Outputs a quad mesh instead of triangles, which forces the output
   * format to FBX rather than GLB. `ModelVersion.H3_5` and
   * `ModelVersion.P1` reject it.
   */
  quad?: boolean;
  /**
   * Enhances a low-resolution input before generation at no extra cost. Only
   * `ModelVersion.H3_5` accepts `true`.
   */
  upscale?: boolean;
  smart_low_poly?: boolean;
  generate_parts?: boolean;
  compress?: string;
  export_uv?: boolean;
  export_orientation?: ExportOrientationValue;
  style?: string;
  [key: string]: any;
}

export interface ImageToModelParams extends TextureVersionParams {
  /** A public URL, a `file_token`, or the `task_id` of an earlier image task. */
  input: FileInput;
  /**
   * See `ModelVersion`. Defaults to `ModelVersion.H3_1` when unset: the API
   * currently rejects generation requests that omit it.
   */
  model?: string;
  enable_image_autofix?: boolean;
  model_seed?: number;
  texture_seed?: number;
  texture?: boolean;
  pbr?: boolean;
  texture_quality?: TextureQualityValue;
  texture_alignment?: 'original_image' | 'geometry';
  geometry_quality?: 'standard' | 'detailed';
  face_limit?: number;
  auto_size?: boolean;
  orientation?: 'default' | 'align_image';
  /**
   * Outputs a quad mesh instead of triangles, which forces the output
   * format to FBX rather than GLB. `ModelVersion.H3_5` and
   * `ModelVersion.P1` reject it.
   */
  quad?: boolean;
  /**
   * Enhances a low-resolution input before generation at no extra cost. Only
   * `ModelVersion.H3_5` accepts `true`.
   */
  upscale?: boolean;
  smart_low_poly?: boolean;
  generate_parts?: boolean;
  compress?: string;
  export_uv?: boolean;
  export_orientation?: ExportOrientationValue;
  style?: string;
  [key: string]: any;
}

export interface MultiviewToModelParams extends TextureVersionParams {
  /** 2 to 4 images keyed by angle (recommended). Mutually exclusive with `inputs` and `input_task_id`. */
  views?: ViewImages;
  /**
   * Exactly 4 views in [front, left, back, right] order. The front view is
   * mandatory and at least 2 views are required; pass `null` to skip one.
   */
  inputs?: Array<FileInput | null | undefined>;
  /** Reuse the 4-view output of an `imageToMultiview` or `editMultiview` task. */
  input_task_id?: string;
  /**
   * See `ModelVersion`. Defaults to `ModelVersion.H3_1` when unset: the API
   * currently rejects generation requests that omit it.
   */
  model?: string;
  texture_alignment?: 'original_image' | 'geometry';
  orientation?: 'default' | 'align_image';
  model_seed?: number;
  texture_seed?: number;
  texture?: boolean;
  pbr?: boolean;
  texture_quality?: TextureQualityValue;
  geometry_quality?: 'standard' | 'detailed';
  face_limit?: number;
  auto_size?: boolean;
  /**
   * Outputs a quad mesh instead of triangles, which forces the output
   * format to FBX rather than GLB. `ModelVersion.H3_5` and
   * `ModelVersion.P1` reject it.
   */
  quad?: boolean;
  /**
   * Enhances a low-resolution input before generation at no extra cost. Only
   * `ModelVersion.H3_5` accepts `true`.
   */
  upscale?: boolean;
  smart_low_poly?: boolean;
  generate_parts?: boolean;
  compress?: string;
  export_uv?: boolean;
  export_orientation?: ExportOrientationValue;
  [key: string]: any;
}

export interface TextToImageParams extends TaskLabels {
  /** Required unless `template` is set. */
  prompt?: string;
  model?: ImageModelValue | (string & {});
  /** A resolution tier such as `'2K'`, or exact pixels such as `'2048x2048'`. */
  size?: string;
  /** Only `chat_image_2` and the 2.5 models accept this; others reject the request. */
  quality?: ImageQualityValue;
  /** Only the 2.5 models honour this; others ignore it. */
  background?: ImageBackgroundValue;
  /** Only the banana models accept this; use `size` for seedream and chat_image. */
  aspect_ratio?: AspectRatioValue;
  output_format?: ImageFormatValue;
  /** Only the seedream models honour this. */
  watermark?: boolean;
  template?: ImageTemplateValue;
  [key: string]: any;
}

export interface ImageToImageParams extends TaskLabels {
  /** A single reference image. Mutually exclusive with `inputs`. */
  input?: FileInput;
  /**
   * Multiple reference images, referenced from `prompt` as `image[1]`,
   * `image[2]` and so on. Max 4 for seedream, 10 for banana, 16 for
   * chat_image. URLs and file_tokens only; a task_id must go in `input`.
   * Mutually exclusive with `input`.
   */
  inputs?: FileInput[];
  /** Required unless `template` is set. */
  prompt?: string;
  /** Note that `seedream_v4` is text-to-image only. */
  model?: ImageModelValue | (string & {});
  size?: string;
  quality?: ImageQualityValue;
  background?: ImageBackgroundValue;
  aspect_ratio?: AspectRatioValue;
  output_format?: ImageFormatValue;
  template?: ImageTemplateValue;
  [key: string]: any;
}

export interface EditMultiviewParams extends TaskLabels {
  /**
   * The `task_id` of an earlier successful `imageToMultiview` task; nothing
   * else is accepted.
   */
  input: string;
  /** 1 to 4 per-view edit instructions. */
  prompts: MultiviewPrompt[];
  [key: string]: any;
}

export interface ConvertModelParams extends TaskLabels {
  input: string;
  format: 'GLTF' | 'GLB' | 'USDZ' | 'FBX' | 'OBJ' | 'STL' | '3MF';
  quad?: boolean;
  face_limit?: number;
  texture_size?: number;
  texture_format?: string;
  flatten_bottom?: boolean;
  flatten_bottom_threshold?: number;
  pivot_to_center_bottom?: boolean;
  with_animation?: boolean;
  pack_uv?: boolean;
  force_symmetry?: boolean;
  bake?: boolean;
  part_names?: string[];
  /** Only OBJ and GLTF honour this. */
  export_vertex_colors?: boolean;
  /** What `scale_value` means; see `ScaleMode`. The two must be set together. */
  scale_mode?: (typeof ScaleMode)[keyof typeof ScaleMode];
  /** A multiplier for `ScaleMode.FACTOR`, otherwise the target size in meters: 0.1 for 100 mm. */
  scale_value?: number;
  /** Older form of `ScaleMode.FACTOR`; cannot be combined with `scale_mode`. */
  scale_factor?: number;
  /** Strips root motion from animated models. */
  animate_in_place?: boolean;
  export_orientation?: ExportOrientationValue;
  fbx_preset?: (typeof FbxPreset)[keyof typeof FbxPreset];
  /** See `TexturePackaging`. Only FBX output accepts it. */
  texture_packaging?: (typeof TexturePackaging)[keyof typeof TexturePackaging];
  [key: string]: any;
}

/**
 * Guides `textureModel`. `text`, `image` and `images` are mutually
 * exclusive, and `style_image` may only accompany `text`.
 */
export interface TexturePrompt {
  text?: string;
  /** A single reference image. */
  image?: FileInput;
  /** 2 to 4 reference images keyed by angle. */
  images?: ViewImages;
  /** A style reference used together with `text`. */
  style_image?: FileInput;
}

export interface TextureModelParams extends TaskLabels {
  /** The task_id of a Tripo-generated or imported model. */
  input: string;
  /** See `TextureVersion`; the server defaults to `TextureVersion.V3_5`. */
  model?: string;
  /** May be omitted for models generated by Tripo, which then reuse their original prompt. */
  texture_prompt?: TexturePrompt;
  texture?: boolean;
  pbr?: boolean;
  model_seed?: number;
  texture_seed?: number;
  texture_quality?: TextureQualityValue;
  texture_alignment?: 'original_image' | 'geometry';
  /**
   * Removes baked-in lighting from the texture. The server defaults to
   * `true` when `TextureVersion.V3_5` or `S1_0` is requested explicitly, and
   * to `false` otherwise.
   */
  delight?: boolean;
  compress?: string;
  bake?: boolean;
  part_names?: string[];
  /** @deprecated Use `texture_prompt.text`. Moved there automatically; removed in 1.0. */
  text_prompt?: string;
  /** @deprecated Use `texture_prompt.image`. Moved there automatically; removed in 1.0. */
  image_prompt?: FileInput;
  /** @deprecated Use `texture_prompt.style_image`. Moved there automatically; removed in 1.0. */
  style_image?: FileInput;
  [key: string]: any;
}

export interface SegmentMeshParams extends TaskLabels {
  input: string;
  /** See `SegmentModel`. */
  model?: string;
  /** See `SegmentationMode`; the server defaults to `PART`. */
  segmentation_mode?: (typeof SegmentationMode)[keyof typeof SegmentationMode];
  /** Guides the split, in at most 1024 characters. Required for `SegmentationMode.COLOR`. */
  prompt?: string;
  segmentation_granularity?: (typeof SegmentationGranularity)[keyof typeof SegmentationGranularity];
  /** Splits along connected components. The server defaults to `true`. */
  split_by_connectivity?: boolean;
  /**
   * A reference image such as a segmentation mask: a file_token, a URL, or the
   * ID of a segment mask session that finished with a chosen mask. When set,
   * `prompt` and the two options above are ignored.
   */
  ref_image?: string;
  [key: string]: any;
}

export interface SmartSegmentParams extends TaskLabels {
  seg_type: (typeof SegType)[keyof typeof SegType];
  /**
   * A file_token, URL or task_id: a PNG, JPEG or WebP image for
   * `SegType.IMAGE`, or a GLB model for `SegType.MODEL`.
   */
  input: string;
  granularity?: (typeof SmartSegmentGranularity)[keyof typeof SmartSegmentGranularity];
  /** Names the parts to look for, e.g. `'character with sword and armor'`. */
  hint?: string;
  /**
   * Column-major 4×4 matrix (16 numbers) applied to the input model.
   * Required for `SegType.MODEL`; see `IDENTITY_TRANSFORM`.
   */
  transform?: readonly number[];
  [key: string]: any;
}

export interface ImageToSplatParams extends TaskLabels {
  /** A file_token or URL of a PNG, JPEG or WebP image, or the task_id of an earlier image generation task. */
  input: string;
  model_seed?: number;
  [key: string]: any;
}

export interface ImageToDepthParams extends TaskLabels {
  /** A file_token or URL of an image, or the task_id of an earlier image generation task. */
  input: string;
  /** See `DepthKind`; the server defaults to `GRAY`. */
  kind?: (typeof DepthKind)[keyof typeof DepthKind];
  /** Processing resolution, 126 to 2016; the server defaults to 504. */
  process_res?: number;
  [key: string]: any;
}

export interface PrintAutofixParams extends TaskLabels {
  /**
   * A task_id, file_token or URL. Files need a lower-case glb, fbx, stl, ply,
   * obj, usd or usdz extension.
   */
  input: string;
  /**
   * Intended length of the longest side in millimeters. It only decides which
   * walls count as thinner than 1 mm; the model is not resized.
   */
  max_size_3d_printer: number;
  /**
   * Repairs the mesh instead of only checking it. The check is free; a repair
   * is billed only if it produces a new model.
   */
  autofix_3d_printer?: boolean;
  /** Only `'default'` is supported. */
  model?: string;
  [key: string]: any;
}

export interface SegmentMaskSessionParams {
  /**
   * A file_token or URL. Use a square image: masks are square, and do not line
   * up with the pixels of any other shape.
   */
  image: string;
  /** Opens with a suggested split, billed as one turn. The server defaults to `true`. */
  auto_analyze?: boolean;
  [key: string]: any;
}

export interface ImportModelParams extends TaskLabels {
  /**
   * A file_token or URL of a GLB, GLTF, FBX, OBJ or STL file of at most
   * 150 MB. Use `uploadLargeFile` for files over 60 MB.
   */
  input: string;
  [key: string]: any;
}

export interface CompleteMeshParams extends TaskLabels {
  input: string;
  model?: string;
  part_names?: string[];
  completion_mode?: (typeof CompletionMode)[keyof typeof CompletionMode];
  [key: string]: any;
}

export interface DecimateMeshParams extends TaskLabels {
  input: string;
  /** See `DecimateModel`. */
  model?: string;
  face_limit?: number;
  quad?: boolean;
  bake?: boolean;
  part_names?: string[];
  /** Only `DecimateModel.V3_0` and `V4_0` accept this; other models reject the request with code 1004. */
  smart_uv?: boolean;
  [key: string]: any;
}

export interface MeshUVParams extends TaskLabels {
  /**
   * A generation `task_id`, a `file_token`, or a public model URL. The model
   * must not exceed 80,000 equivalent triangles (a quad counts as two);
   * larger models are accepted but the task then fails and refunds credits.
   */
  input: string;
  /** Only `'default'` is supported. */
  model?: string;
  /** Defaults to `true`. `false` skips texture baking and returns UV'd geometry only. */
  bake?: boolean;
  export_orientation?: ExportOrientationValue;
  /** `'geometry'` applies meshopt compression. */
  compress?: string;
  [key: string]: any;
}

export interface RigModelParams extends TaskLabels {
  input: string;
  /**
   * See `RigModel`. Defaults to `RigModel.V3_0` when unset: the API
   * currently rejects rig requests that omit it.
   */
  model?: string;
  rig_type?: string;
  spec?: RigSpecValue;
  out_format?: 'glb' | 'fbx';
  [key: string]: any;
}

export interface RetargetAnimationParams extends TaskLabels {
  input: string;
  animation?: string;
  animations?: string[];
  out_format?: 'glb' | 'fbx';
  bake_animation?: boolean;
  export_with_geometry?: boolean;
  animate_in_place?: boolean;
  [key: string]: any;
}

// ─── Client ─────────────────────────────────────────────────────────────────

export class TripoClient {
  constructor(options?: TripoClientOptions);

  getBalance(): Promise<Balance>;
  /** Credits consumed per task, newest first; 50 records unless `limit` is set. */
  getUsage(options?: { limit?: number; offset?: number }): Promise<UsageRecord[]>;
  /** Successful tasks created in a time window with this API key, newest first. */
  getUsageHistory(options: UsageHistoryOptions): Promise<UsageHistoryPage>;
  uploadFile(
    file: Blob | ArrayBuffer | Uint8Array | AsyncIterable<Uint8Array>,
    options?: { filename?: string; contentType?: string }
  ): Promise<{ file_token: string; [key: string]: any }>;
  /** Reserve a `file_token` and a storage URL; `format` is the file extension. */
  presignUpload(format: string): Promise<PresignedUpload>;
  /**
   * Upload straight to storage, recommended over 60 MB. For a file on disk
   * pass `await fs.openAsBlob(path)`; streams are not accepted. `format`
   * defaults to the extension of `file.name`.
   */
  uploadLargeFile(
    file: Blob | ArrayBuffer | ArrayBufferView,
    options?: { format?: string; signal?: AbortSignal }
  ): Promise<{ file_token: string }>;

  getTask(taskId: string): Promise<Task>;
  /** Batch-query up to `MAX_LIST_TASKS` tasks. */
  listTasks(taskIds: string[]): Promise<TaskList>;
  waitForTask(taskId: string, options?: WaitForTaskOptions): Promise<Task>;

  textToModel(params: TextToModelParams): Promise<string>;
  imageToModel(params: ImageToModelParams): Promise<string>;
  multiviewToModel(params: MultiviewToModelParams): Promise<string>;
  /** The finished task's `output.model_url` is a `.splat` file. */
  imageToSplat(params: ImageToSplatParams): Promise<string>;
  /** The finished task reports the depth map in `output.depth_image_url`. */
  imageToDepth(params: ImageToDepthParams): Promise<string>;

  textToImage(params: TextToImageParams): Promise<string>;
  imageToImage(params: ImageToImageParams): Promise<string>;
  imageToMultiview(params: TaskLabels & { input: FileInput; [key: string]: any }): Promise<string>;
  editMultiview(params: EditMultiviewParams): Promise<string>;

  textureModel(params: TextureModelParams): Promise<string>;
  convertModel(params: ConvertModelParams): Promise<string>;
  /** The finished task can be the `input` of the post-processing endpoints. */
  importModel(params: ImportModelParams): Promise<string>;

  segmentMesh(params: SegmentMeshParams): Promise<string>;
  /** The finished task reports the segmented model in `output.seg_model_url`. */
  smartSegment(params: SmartSegmentParams): Promise<string>;
  completeMesh(params: CompleteMeshParams): Promise<string>;
  decimateMesh(params: DecimateMeshParams): Promise<string>;
  meshUV(params: MeshUVParams): Promise<string>;
  /** Check a model for 3D printing and optionally repair it; see `output.printable`. */
  printAutofix(params: PrintAutofixParams): Promise<string>;

  /**
   * Open a conversation that produces a segmentation mask. The server reserves
   * 200 credits until the session ends, so always finish it.
   */
  /** The models that `createChatCompletion` accepts. */
  listChatModels(): Promise<ChatModel[]>;
  /** The server gives up after 60 seconds; use `streamChatCompletion` for long replies. */
  createChatCompletion(params: ChatCompletionParams, options?: { signal?: AbortSignal }): Promise<ChatCompletion>;
  /** Passes every chunk to `onChunk` and resolves with the assembled completion. */
  streamChatCompletion(
    params: ChatCompletionParams,
    options?: { onChunk?: (chunk: ChatChunk) => void; signal?: AbortSignal }
  ): Promise<ChatCompletion>;

  createSegmentMaskSession(params: SegmentMaskSessionParams): Promise<SegmentMaskSession>;
  getSegmentMaskSession(sessionId: string): Promise<SegmentMaskSession>;
  /**
   * Send an instruction and wait for the answer, for up to 5 minutes.
   * `onProgress` receives the assistant's interim text.
   */
  sendSegmentMaskMessage(
    sessionId: string,
    content: string,
    options?: { onProgress?: (assistantReply: string) => void; signal?: AbortSignal }
  ): Promise<SegmentMaskReply>;
  /**
   * End the session, keeping `mask_version`. Without one the session ends with
   * no mask, which cannot be undone.
   */
  finishSegmentMaskSession(sessionId: string, options?: { mask_version?: number | null }): Promise<SegmentMaskResult>;

  rigCheck(params: TaskLabels & { input: string; [key: string]: any }): Promise<string>;
  rigModel(params: RigModelParams): Promise<string>;
  retargetAnimation(params: RetargetAnimationParams): Promise<string>;

  run<P>(
    createFn: (params: P) => Promise<string>,
    params: P,
    waitOptions?: WaitForTaskOptions
  ): Promise<Task>;

  /** Resolves to `null` without a model output; throws `TripoError` once the files have expired. */
  downloadModel(
    task: Task
  ): Promise<{ url: string; contentType: string | null; data: ArrayBuffer } | null>;
}

export function toFileDescriptor(input: FileInput): string | FileDescriptor;

/**
 * The lower-case file extension of a model URL without the leading dot
 * (e.g. `'glb'`, `'fbx'`), or `''` if the URL carries none.
 *
 * Do not assume GLB: setting `quad` on a generation task forces FBX output,
 * and `convertModel` emits whichever format was requested.
 */
export function modelExtension(url: string): string;

/**
 * A download-ready `<name>.<ext>` for a downloaded model, falling back to
 * `glb` when the URL carries no extension.
 */
export function modelFilename(downloaded: { url: string }, name: string): string;

export default TripoClient;

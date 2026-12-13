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
 * endpoints and via `model` on `textureModel`. `TextureQuality.FAST` and
 * `delight` require `V3_5`.
 */
export const TextureVersion: {
  readonly V3_5: 'v3.5-20260815';
  readonly V3_0: 'v3.0-20250812';
  /**
   * @deprecated Model retired on API v3 (`400 / 2015`). Use `texture_version` on the 3D generation
   * endpoints or `model` on `textureModel`: omitting the field or passing `TextureVersion.V3_0`
   * executes on V3.5 (`delight` defaults to `false`); passing `TextureVersion.V3_5` explicitly
   * defaults `delight` to `true`. Kept as an SDK constant for backwards compatibility.
   */
  readonly V2_5: 'v2.5-20250123';
};

/** `model` values for `decimateMesh`; the server defaults to `V2_0`. */
export const DecimateModel: {
  readonly V1_0: 'v1.0';
  readonly V2_0: 'v2.0';
  readonly V3_0: 'v3.0';
};

/** `model` values for `segmentMesh`; the server defaults to `V2`. */
export const SegmentModel: {
  /**
   * @deprecated Model retired on API v3 (`400 / 2015`). Use `SegmentModel.V2`.
   * Kept as an SDK constant for backwards compatibility.
   */
  readonly V1: 'v1.0-20250506';
  readonly V2: 'v2.0-20260430';
};

export const SegmentationGranularity: {
  readonly SIMPLE: 'simple';
  readonly BALANCED: 'balanced';
  readonly DETAILED: 'detailed';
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

/** The most task IDs `listTasks` accepts per call. */
export const MAX_LIST_TASKS: 100;

/** The most records `getUsage` returns per call. */
export const MAX_USAGE_LIMIT: 200;

/** The column-major 4×4 identity matrix, a `smartSegment` `transform` that changes nothing. */
export const IDENTITY_TRANSFORM: readonly number[];

export const ModelVersion: {
  /** Public preview. Does not support `quad` or `smart_low_poly`. */
  readonly H3_5: 'v3.5-20261108';
  readonly H3_1: 'v3.1-20260211';
  readonly H3_0: 'v3.0-20250812';
  /**
   * @deprecated Model retired on API v3 (`400 / 2015`). Use `ModelVersion.H3_1` or `ModelVersion.H3_5`.
   * Kept as an SDK constant for backwards compatibility.
   */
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
  /**
   * Runs on V3.5; supported on `textToModel`, `imageToModel`, `multiviewToModel`,
   * and `textureModel` when the texture version is omitted, `TextureVersion.V3_0`,
   * or `TextureVersion.V3_5` (retired `TextureVersion.V2_5` returns `400 / 2015`).
   */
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
  /** Segmentation mask produced by `smartSegment`. */
  mask_url?: string;
  /** Comma-separated part list detected by `smartSegment`. */
  prompt?: string;
  /** IDs of the segmentation and generation tasks `smartSegment` ran internally. */
  seg_task_id?: string;
  model_task_id?: string;
  riggable?: boolean;
  rig_type?: string;
  [key: string]: any;
}

export interface Task {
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
  /** ISO 8601 creation time. */
  created_at?: string;
  /** ISO 8601 completion time; absent until the task reaches a terminal status. */
  completed_at?: string;
  running_left_time?: number;
  queuing_num?: number;
  error_code?: number;
  error_message?: string;
  [key: string]: any;
}

export interface Balance {
  balance: number;
  frozen?: number;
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
  /** ISO 8601 creation time. */
  created_at: string;
  [key: string]: any;
}

export interface PresignedUpload {
  /** Storage URL to PUT the file to, without the API key. */
  presigned_url: string;
  file_token: string;
  /** Seconds until `presigned_url` expires. */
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
export interface TextureVersionParams {
  /** See `TextureVersion`. The server picks the default for `model` when unset. */
  texture_version?: string;
  /**
   * Removes baked-in lighting from the texture. When omitted, defaults to
   * `true` if `texture_version` is `TextureVersion.V3_5`, and `false` if
   * `texture_version` is omitted or `TextureVersion.V3_0`; an explicit value
   * takes precedence.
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
   * format to FBX rather than GLB. Within the P series only
   * `ModelVersion.P2` accepts it.
   */
  quad?: boolean;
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
   * format to FBX rather than GLB. Within the P series only
   * `ModelVersion.P2` accepts it.
   */
  quad?: boolean;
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
   * format to FBX rather than GLB. Within the P series only
   * `ModelVersion.P2` accepts it.
   */
  quad?: boolean;
  smart_low_poly?: boolean;
  generate_parts?: boolean;
  compress?: string;
  export_uv?: boolean;
  export_orientation?: ExportOrientationValue;
  [key: string]: any;
}

export interface TextToImageParams {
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

export interface ImageToImageParams {
  /** A single reference image. Mutually exclusive with `inputs`. */
  input?: FileInput;
  /**
   * Multiple reference images, referenced from `prompt` as `image[1]`,
   * `image[2]` and so on. Max 4 for seedream, 10 for banana, 16 for
   * chat_image. Mutually exclusive with `input`.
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

export interface EditMultiviewParams {
  /**
   * The `task_id` of an earlier successful multiview task. The API
   * documents file_token and URL inputs too, but the service currently
   * rejects anything that is not a task_id.
   */
  input: string;
  /** 1 to 4 per-view edit instructions. */
  prompts: MultiviewPrompt[];
  [key: string]: any;
}

export interface ConvertModelParams {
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
  /** Uniform output scale; the server defaults to 1. */
  scale_factor?: number;
  /** Strips root motion from animated models. */
  animate_in_place?: boolean;
  export_orientation?: ExportOrientationValue;
  fbx_preset?: (typeof FbxPreset)[keyof typeof FbxPreset];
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

export interface TextureModelParams {
  /** The task_id of a Tripo-generated or imported model. */
  input: string;
  /**
   * See `TextureVersion`. When omitted or set to `TextureVersion.V3_0`, the
   * server executes on V3.5 with `delight` defaulting to `false`; passing
   * `TextureVersion.V3_5` explicitly defaults `delight` to `true`.
   */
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
   * Removes baked-in lighting from the texture. Defaults to `true` when
   * `TextureVersion.V3_5` is specified explicitly, and `false` when `model`
   * is omitted or set to `TextureVersion.V3_0`.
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

export interface SegmentMeshParams {
  input: string;
  /** See `SegmentModel`. */
  model?: string;
  /** `SegmentModel.V2` only. */
  segmentation_granularity?: (typeof SegmentationGranularity)[keyof typeof SegmentationGranularity];
  /** `SegmentModel.V2` only; splits along connected components. The server defaults to `true`. */
  split_by_connectivity?: boolean;
  /**
   * `SegmentModel.V2` only. A file_token or URL of a reference image, such
   * as a segmentation mask; when set, the two options above are ignored.
   */
  ref_image?: string;
  [key: string]: any;
}

export interface SmartSegmentParams {
  seg_type: (typeof SegType)[keyof typeof SegType];
  /**
   * A file_token or URL: a PNG, JPEG or WebP image for `SegType.IMAGE`, or
   * a GLB model for `SegType.MODEL`.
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

export interface ImageToSplatParams {
  /** A file_token or URL of a PNG, JPEG or WebP image. */
  input: string;
  model_seed?: number;
  [key: string]: any;
}

export interface ImportModelParams {
  /**
   * A file_token or URL of a GLB, GLTF, FBX, OBJ or STL file of at most
   * 150 MB. Use `uploadLargeFile` for files over 60 MB.
   */
  input: string;
  [key: string]: any;
}

export interface CompleteMeshParams {
  input: string;
  model?: string;
  part_names?: string[];
  completion_mode?: (typeof CompletionMode)[keyof typeof CompletionMode];
  [key: string]: any;
}

export interface DecimateMeshParams {
  input: string;
  /** See `DecimateModel`. */
  model?: string;
  face_limit?: number;
  quad?: boolean;
  bake?: boolean;
  part_names?: string[];
  /** Only `DecimateModel.V3_0` accepts this; other models reject the request with code 1004. */
  smart_uv?: boolean;
  [key: string]: any;
}

export interface MeshUVParams {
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

export interface RigModelParams {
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

export interface RetargetAnimationParams {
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

  textToImage(params: TextToImageParams): Promise<string>;
  imageToImage(params: ImageToImageParams): Promise<string>;
  imageToMultiview(params: { input: FileInput; [key: string]: any }): Promise<string>;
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

  rigCheck(params: { input: string; [key: string]: any }): Promise<string>;
  rigModel(params: RigModelParams): Promise<string>;
  retargetAnimation(params: RetargetAnimationParams): Promise<string>;

  run<P>(
    createFn: (params: P) => Promise<string>,
    params: P,
    waitOptions?: WaitForTaskOptions
  ): Promise<Task>;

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

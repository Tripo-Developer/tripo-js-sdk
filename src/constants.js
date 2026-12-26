/**
 * Enumerations and public constants for the Tripo3D v3 API.
 *
 * Kept as frozen plain objects (not TS enums) so the module works in
 * pure JavaScript environments — Node.js, browsers, edge runtimes, etc.
 */

/** Default REST endpoint (China). Overseas: `https://openapi.tripo3d.ai/v3`. */
export const DEFAULT_BASE_URL = 'https://openapi.tripo3d.com/v3';

/** Task lifecycle statuses returned by `GET /v3/tasks/{task_id}`. */
export const TaskStatus = Object.freeze({
  QUEUED: 'queued',
  RUNNING: 'running',
  SUCCESS: 'success',
  FAILED: 'failed',
  CANCELLED: 'cancelled',
  UNKNOWN: 'unknown',
  BANNED: 'banned',
  EXPIRED: 'expired',
});

/** Terminal statuses — a task will not change once it enters one of these. */
export const TERMINAL_STATUSES = Object.freeze([
  TaskStatus.SUCCESS,
  TaskStatus.FAILED,
  TaskStatus.CANCELLED,
  TaskStatus.BANNED,
  TaskStatus.EXPIRED,
]);

/**
 * Preset animation identifiers accepted by `POST /v3/animations/retarget`.
 * Combine at most 5 in a single retarget call.
 */
export const Animation = Object.freeze({
  IDLE: 'preset:idle',
  WALK: 'preset:walk',
  RUN: 'preset:run',
  DIVE: 'preset:dive',
  CLIMB: 'preset:climb',
  JUMP: 'preset:jump',
  SLASH: 'preset:slash',
  SHOOT: 'preset:shoot',
  HURT: 'preset:hurt',
  FALL: 'preset:fall',
  TURN: 'preset:turn',
  QUADRUPED_WALK: 'preset:quadruped:walk',
  HEXAPOD_WALK: 'preset:hexapod:walk',
  OCTOPOD_WALK: 'preset:octopod:walk',
  SERPENTINE_MARCH: 'preset:serpentine:march',
  AQUATIC_MARCH: 'preset:aquatic:march',
});

/** Skeleton topology types for `POST /v3/animations/rig`. */
export const RigType = Object.freeze({
  BIPED: 'biped',
  QUADRUPED: 'quadruped',
  HEXAPOD: 'hexapod',
  OCTOPOD: 'octopod',
  AVIAN: 'avian',
  SERPENTINE: 'serpentine',
  AQUATIC: 'aquatic',
  OTHERS: 'others',
});

/**
 * Rig specifications — controls bone naming/hierarchy conventions. Only
 * honoured for `RigType.BIPED`. `ACTORCORE`, `UNITY`, `UNREAL` and `VRM`
 * require `RigModel.V3_0`.
 */
export const RigSpec = Object.freeze({
  MIXAMO: 'mixamo',
  TRIPO: 'tripo',
  ACTORCORE: 'actorcore',
  UNITY: 'unity',
  UNREAL: 'unreal',
  VRM: 'vrm',
});

/**
 * `model` values accepted by `POST /v3/animations/rig`. `V1_0` rigs bipeds
 * only; `V2_5` and `V3_0` rig every `RigType`, and only `V3_0` accepts
 * `RigType.OTHERS`.
 */
export const RigModel = Object.freeze({
  V1_0: 'v1.0-20240301',
  V2_5: 'v2.5-20260210',
  V3_0: 'v3.0-20260909',
});

/**
 * Texture models, selectable via `texture_version` on the 3D generation
 * endpoints and via `model` on `POST /v3/models/texture`.
 * The server defaults to `V3_5`.
 */
export const TextureVersion = Object.freeze({
  V3_5: 'v3.5-20260815',
  /** Still accepted, but the server runs it as `V3_5`. */
  V3_0: 'v3.0-20250812',
  /** @deprecated Retired by Tripo3D on 2026-12-01; requests fail with code 2015. */
  V2_5: 'v2.5-20250123',
  /** Must be requested explicitly; only supports `TextureQuality.STANDARD`. */
  S1_0: 'S-v1.0-20261209',
});

/**
 * `model` values accepted by `POST /v3/mesh/decimate`. The server defaults
 * to `V2_0`. `smart_uv` requires `V3_0`, and `V1_0` accepts neither `bake`
 * nor `part_names`.
 */
export const DecimateModel = Object.freeze({
  V1_0: 'v1.0',
  V2_0: 'v2.0',
  V3_0: 'v3.0',
  /** Raises the quad `face_limit` ceiling to 25,000. */
  V4_0: 'v4.0',
});

/**
 * `model` values accepted by `POST /v3/mesh/segment`. The server defaults
 * to `V2`.
 */
export const SegmentModel = Object.freeze({
  /** @deprecated Retired by Tripo3D on 2026-12-01; requests fail with code 2015. */
  V1: 'v1.0-20250506',
  V2: 'v2.0-20260430',
});

/** `segmentation_granularity` of `POST /v3/mesh/segment`; defaults to `BALANCED`. */
export const SegmentationGranularity = Object.freeze({
  SIMPLE: 'simple',
  BALANCED: 'balanced',
  DETAILED: 'detailed',
});

/**
 * `seg_type` of `POST /v3/mesh/smartsegment`. `IMAGE` generates a model from
 * a PNG, JPEG or WebP image and segments it; `MODEL` segments an existing
 * GLB model and requires a `transform`.
 */
export const SegType = Object.freeze({
  IMAGE: 'image',
  MODEL: 'model',
});

/**
 * `granularity` of `POST /v3/mesh/smartsegment`. The server defaults to
 * `MEDIUM`.
 */
export const SmartSegmentGranularity = Object.freeze({
  COARSE: 'coarse',
  MEDIUM: 'medium',
  FINE: 'fine',
});

/**
 * `completion_mode` of `POST /v3/mesh/complete`. `AI_COMPLETION` (the
 * default) fills missing regions with generated geometry; `QUICK_CAP`
 * closes open boundaries without AI generation.
 */
export const CompletionMode = Object.freeze({
  AI_COMPLETION: 'ai_completion',
  QUICK_CAP: 'quick_cap',
});

/**
 * `fbx_preset` compatibility profile of `POST /v3/models/convert`; defaults
 * to `BLENDER`. `BAKE_SCALE` bakes the scale transform into the geometry
 * instead of keeping it on the node transform.
 */
export const FbxPreset = Object.freeze({
  BLENDER: 'blender',
  MAX_3DS: '3dsmax',
  MIXAMO: 'mixamo',
  BAKE_SCALE: 'bake_scale',
});

/** `model` values accepted by the 3D generation endpoints. */
export const ModelVersion = Object.freeze({
  /**
   * The flagship H series model. It accepts `upscale` and up to 2,000,000
   * triangles (5,000,000 with detailed geometry), but rejects `quad` and
   * `smart_low_poly`.
   */
  H3_5: 'v3.5-20261108',
  H3_1: 'v3.1-20260211',
  H3_0: 'v3.0-20250812',
  /** @deprecated Retired by Tripo3D on 2026-12-01; requests fail with code 2015. */
  H2_5: 'v2.5-20250123',
  P1: 'P1-20260311',
  /**
   * Next-generation P series. The only P-series model that accepts `quad`,
   * and unlike P1 it supports face limits up to 50,000 triangles (25,000
   * with `quad`).
   */
  P2: 'P2-20260801',
});

/**
 * `model` values accepted by `POST /v3/generation/text-to-image` and
 * `POST /v3/generation/image-to-image`.
 *
 * `chat_image_1` and `chat_image_1.5` are omitted: they were retired on
 * 2026-10-23 and 2026-12-01.
 */
export const ImageModel = Object.freeze({
  /** The text-to-image default; image-to-image rejects it. */
  SEEDREAM_V4: 'seedream_v4',
  SEEDREAM_V5: 'seedream_v5',
  BANANA: 'banana',
  BANANA_PRO: 'banana_pro',
  BANANA2: 'banana2',
  CHAT_IMAGE_2: 'chat_image_2',
  CHAT_IMAGE_2_5_FLARE: 'chat_image_2.5_flare',
  CHAT_IMAGE_2_5_SUNBURST: 'chat_image_2.5_sunburst',
});

/**
 * `quality` render tiers for image generation. Only `chat_image_2` and the
 * 2.5 models accept this parameter; any other model rejects the request
 * outright. Omitting it is equivalent to `low` — note this differs from
 * OpenAI's own `auto` default, which is not supported here.
 *
 * `XHIGH` and `MAX` are exclusive to the 2.5 models. `HIGH` and above cost
 * extra credits and take noticeably longer.
 */
export const ImageQuality = Object.freeze({
  LOW: 'low',
  MEDIUM: 'medium',
  HIGH: 'high',
  XHIGH: 'xhigh',
  MAX: 'max',
});

/**
 * `background` handling modes, supported only by the 2.5 models. Other
 * models ignore the field rather than rejecting the request.
 * `TRANSPARENT` requires `output_format: 'png'`.
 */
export const ImageBackground = Object.freeze({
  AUTO: 'auto',
  OPAQUE: 'opaque',
  TRANSPARENT: 'transparent',
});

/** `output_format` of a generated image. */
export const ImageFormat = Object.freeze({
  PNG: 'png',
  JPEG: 'jpeg',
});

/**
 * `aspect_ratio` of a generated image. Only the banana models accept it;
 * seedream and chat_image size their output via `size` instead.
 *
 * The 1:8, 1:4, 4:1 and 8:1 ratios are exclusive to `banana2`.
 */
export const AspectRatio = Object.freeze({
  '1:1': '1:1',
  '2:3': '2:3',
  '3:2': '3:2',
  '3:4': '3:4',
  '4:3': '4:3',
  '4:5': '4:5',
  '5:4': '5:4',
  '9:16': '9:16',
  '16:9': '16:9',
  '21:9': '21:9',
  '1:8': '1:8',
  '1:4': '1:4',
  '4:1': '4:1',
  '8:1': '8:1',
});

/**
 * `template` presets for image generation. Setting one makes `prompt`
 * optional.
 *
 * `ASSET_EXTRACTION` is accepted only by text-to-image and `ENHANCE_3D`
 * only by image-to-image; the rest work on both.
 */
export const ImageTemplate = Object.freeze({
  ASSET_EXTRACTION: 'asset_extraction',
  CHARACTER_COMPLETION: 'character_completion',
  T_POSE: 't_pose',
  VARIANTS: 'variants',
  FIGURE: 'figure',
  ENHANCE_3D: '3d_enhance',
});

/**
 * `export_orientation` (forward axis) of a generated model.
 *
 * It applies to that generation only. If the model will be fed into
 * post-processing (texture, rig, retarget, convert), leave this unset and
 * reorient in the last step via `convertModel` instead — a wrongly
 * oriented post-processing result still reports success rather than
 * raising an error.
 */
export const ExportOrientation = Object.freeze({
  PLUS_X: '+x',
  MINUS_X: '-x',
  PLUS_Y: '+y',
  MINUS_Y: '-y',
});

/**
 * `texture_quality` levels for 3D generation and re-texturing. `FAST` runs
 * on `TextureVersion.V3_5`.
 */
export const TextureQuality = Object.freeze({
  FAST: 'fast',
  STANDARD: 'standard',
  DETAILED: 'detailed',
  EXTREME: 'extreme',
});

/**
 * `geometry_quality` levels for 3D generation. Only the H series accepts it.
 */
export const GeometryQuality = Object.freeze({
  STANDARD: 'standard',
  DETAILED: 'detailed',
});

/** `texture_alignment` priority for image- and multiview-based generation. */
export const TextureAlignment = Object.freeze({
  ORIGINAL_IMAGE: 'original_image',
  GEOMETRY: 'geometry',
});

/**
 * `orientation` of a generated model relative to the input image. Only
 * effective when texturing is enabled.
 */
export const Orientation = Object.freeze({
  DEFAULT: 'default',
  ALIGN_IMAGE: 'align_image',
});

/** The four canonical camera angles used by the multiview endpoints. */
export const View = Object.freeze({
  FRONT: 'front',
  LEFT: 'left',
  BACK: 'back',
  RIGHT: 'right',
});

/** Model conversion output formats accepted by `POST /v3/models/convert`. */
export const OutputFormat = Object.freeze({
  GLTF: 'GLTF',
  GLB: 'GLB',
  USDZ: 'USDZ',
  FBX: 'FBX',
  OBJ: 'OBJ',
  STL: 'STL',
  THREEMF: '3MF',
});

/** Texture image formats supported by the conversion API. */
export const TextureFormat = Object.freeze({
  BMP: 'BMP',
  DPX: 'DPX',
  HDR: 'HDR',
  JPEG: 'JPEG',
  OPEN_EXR: 'OPEN_EXR',
  PNG: 'PNG',
  TARGA: 'TARGA',
  TIFF: 'TIFF',
  WEBP: 'WEBP',
});

/**
 * `segmentation_mode` values for `segmentMesh`. The server defaults to `PART`
 * and ignores unknown values.
 */
export const SegmentationMode = Object.freeze({
  PART: 'part',
  /** Splits by color region; requires `prompt` and excludes `ref_image`. */
  COLOR: 'color',
});

/**
 * `scale_mode` values for `convertModel`, which decide what `scale_value`
 * means. OBJ output only supports `FACTOR`.
 */
export const ScaleMode = Object.freeze({
  /** Multiplies the model size by `scale_value`. */
  FACTOR: 'factor',
  /** Makes the model `scale_value` meters tall. */
  HEIGHT: 'height',
  /** Makes the longest side `scale_value` meters long. */
  LONGEST_SIDE: 'longest_side',
});

/** `texture_packaging` values for `convertModel`, accepted for FBX output only. */
export const TexturePackaging = Object.freeze({
  /** Stores the textures inside the .fbx (default). */
  EMBEDDED: 'embedded',
  /** Returns a .zip with the .fbx and its texture folder, which must stay side by side. */
  ZIP: 'zip',
});

/** `kind` values for `imageToDepth`; the server defaults to `GRAY`. */
export const DepthKind = Object.freeze({
  GRAY: 'gray',
  COLOR: 'color',
});

/** `type` values of a `sendSegmentMaskMessage` reply. */
export const SegmentMaskReplyType = Object.freeze({
  /** A text answer without a mask. */
  REPLY: 'reply',
  /** A new mask version. */
  MASK: 'mask',
  /** Drawing the mask failed; send the message again to retry. */
  MASK_FAILED: 'mask_failed',
  /**
   * The session used up its masks or turns. The server has finished it and
   * chosen the latest mask.
   */
  LIMIT_REACHED: 'limit_reached',
});

/** `code` values of a `TripoChatError`. */
export const ChatErrorCode = Object.freeze({
  MODEL_NOT_FOUND: 'model_not_found',
  /**
   * The balance does not cover the credits reserved for the request. Lowering
   * `max_completion_tokens` reserves less.
   */
  INSUFFICIENT_QUOTA: 'insufficient_quota',
  RATE_LIMIT: 'rate_limit_exceeded',
  CONTENT_POLICY: 'content_policy_violation',
  /** The model provider failed; the request is refunded in full. */
  UPSTREAM: 'upstream_error',
  UPSTREAM_TIMEOUT: 'upstream_timeout',
});

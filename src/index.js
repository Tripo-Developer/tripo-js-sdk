/**
 * @vastai/tripo-sdk — public entry point.
 *
 * Named exports are the recommended way to use this SDK:
 *
 *   import { TripoClient, Animation, RigType } from '@vastai/tripo-sdk';
 *
 *   const client = new TripoClient({ apiKey: process.env.TRIPO_API_KEY });
 *   const taskId = await client.textToModel({ prompt: 'a cute cat' });
 *   const task   = await client.waitForTask(taskId);
 *   console.log(task.output.model_url);
 */

export { TripoClient, MAX_LIST_TASKS, MAX_USAGE_LIMIT, IDENTITY_TRANSFORM } from './client.js';

export {
  DEFAULT_BASE_URL,
  TaskStatus,
  TERMINAL_STATUSES,
  Animation,
  RigType,
  RigSpec,
  RigModel,
  TextureVersion,
  DecimateModel,
  SegmentModel,
  SegmentationGranularity,
  SegType,
  SmartSegmentGranularity,
  CompletionMode,
  FbxPreset,
  SegmentationMode,
  ScaleMode,
  TexturePackaging,
  DepthKind,
  SegmentMaskReplyType,
  ChatErrorCode,
  ModelVersion,
  ImageModel,
  ImageQuality,
  ImageBackground,
  ImageFormat,
  AspectRatio,
  ImageTemplate,
  ExportOrientation,
  TextureQuality,
  GeometryQuality,
  TextureAlignment,
  Orientation,
  View,
  OutputFormat,
  TextureFormat,
} from './constants.js';

export {
  TripoError,
  TripoRequestError,
  TripoAPIError,
  TripoChatError,
  TripoTaskError,
  TripoTimeoutError,
  TripoWebhookSignatureError,
} from './errors.js';

export { toFileDescriptor, modelExtension, modelFilename } from './utils.js';

import { TripoClient } from './client.js';
export default TripoClient;

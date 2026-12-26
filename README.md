# @vastai/tripo-sdk

**English** · [简体中文](./README.zh-CN.md)

The official lightweight **JavaScript / TypeScript SDK** for the
[Tripo3D v3 API](https://developers.tripo3d.ai/en/docs/introduction) — a full
AI 3D generation platform covering text-to-3D, image-to-3D, multiview-to-3D,
re-texturing, mesh editing, auto-rigging and animation retargeting.

- Zero runtime dependencies (uses the platform `fetch`).
- Works on Node.js ≥ 18, Bun, Deno and modern browsers / edge runtimes.
- ESM-first with full TypeScript typings shipped in `types/`.
- Automatic retries on transient network / 5xx errors.
- First-class error hierarchy (`TripoAPIError`, `TripoTaskError`, …).
- Convenience `waitForTask()` poller with progress callbacks & timeouts.
- Sibling SDK to [`tripo3d-sdk-rust`](../tripo3d-sdk-rust) and [`tripo3d-sdk-go`](../tripo3d-sdk-go) — same API surface, idiomatic per language.

> Base URL (global): `https://openapi.tripo3d.ai/v3`  
> Base URL (China): `https://openapi.tripo3d.com/v3`  
> This SDK targets the **v3** REST API, not the older `/v2/openapi/task` endpoint.
> Pass `baseUrl` to select your region (see [Client options](#client-options)).

---

## Installation

```bash
npm install @vastai/tripo-sdk
# or
pnpm add @vastai/tripo-sdk
# or
yarn add @vastai/tripo-sdk
```

Then create an API key on the [Tripo console](https://platform.tripo3d.ai/) and
expose it as an environment variable (use [platform.tripo3d.com](https://platform.tripo3d.com/) in China):

```bash
export TRIPO_API_KEY="tsk_..."
```

## Quick start

```js
import { TripoClient, ModelVersion } from '@vastai/tripo-sdk';

const client = new TripoClient({
  // reads process.env.TRIPO_API_KEY
  baseUrl: 'https://openapi.tripo3d.ai/v3', // use https://openapi.tripo3d.com/v3 in China
});

const taskId = await client.textToModel({
  prompt: 'a cute red panda holding bamboo',
  model: ModelVersion.H3_1,
  texture: true,
  pbr: true,
  texture_quality: 'detailed',
});

const task = await client.waitForTask(taskId, {
  pollingIntervalMs: 2000,
  onProgress: (t) => console.log(`${t.status} — ${t.progress ?? 0}%`),
});

console.log('Model URL:', task.output.model_url);
console.log('Preview:',  task.output.rendered_image_url);
```

> ⚠️ Download links are short-lived; query the task again for a fresh one. The files themselves are deleted about 7 days after creation (see `files_expire_at`), so keep your own copy. See `client.downloadModel(task)` for a helper that fetches the primary
> model into an `ArrayBuffer`.

---

## Client options

```ts
new TripoClient({
  apiKey?: string,                          // defaults to TRIPO_API_KEY env var
  baseUrl?: string,                         // global: https://openapi.tripo3d.ai/v3 · China: https://openapi.tripo3d.com/v3
  fetch?: typeof globalThis.fetch,          // inject a custom fetch (e.g. undici)
  timeoutMs?: number,                       // per-request timeout, default 60s
  retries?: number,                         // extra attempts on 5xx / network errors, default 2
  userAgent?: string,
  defaultHeaders?: Record<string, string>,
});
```

---

## API reference

Every generation method returns a `task_id` (`string`). Use `waitForTask()`
(or `client.run(fn, params)`) to await the terminal result.

### Generation

| Method | Endpoint | Description |
| --- | --- | --- |
| `textToModel(params)` | `POST /generation/text-to-model` | Text → 3D model |
| `imageToModel(params)` | `POST /generation/image-to-model` | Single image → 3D model |
| `multiviewToModel(params)` | `POST /generation/multiview-to-model` | 2–4 views (keyed by angle via `views`, or positional `inputs` [front, left, back, right]) → 3D model |
| `textToImage(params)` | `POST /generation/text-to-image` | Concept image from text |
| `imageToImage(params)` | `POST /generation/image-to-image` | Image style / edit |
| `imageToMultiview(params)` | `POST /generation/image-to-multiview` | Image → 4-view sheet |
| `editMultiview(params)` | `POST /generation/edit-multiview` | Refine multiview output |
| `imageToSplat(params)` | `POST /generation/image-to-splat` | Single image → 3D Gaussian splat (`.splat`) |
| `imageToDepth(params)` | `POST /generation/image-to-depth` | Single image → depth map; result in `output.depth_image_url` |

### Model post-processing

| Method | Endpoint | Description |
| --- | --- | --- |
| `textureModel(params)` | `POST /models/texture` | Re-texture an existing model, guided by `texture_prompt` |
| `convertModel(params)` | `POST /models/convert` | Convert to GLTF / FBX / OBJ / STL / USDZ / 3MF |
| `importModel(params)` | `POST /models/import` | Bring an external GLB / GLTF / FBX / OBJ / STL into Tripo for post-processing (free) |
| `segmentMesh(params)` | `POST /mesh/segment` | Semantic segmentation |
| `smartSegment(params)` | `POST /mesh/smartsegment` | Segmentation pipeline from an image (`SegType.IMAGE`) or a GLB (`SegType.MODEL`, needs `transform`); result in `output.seg_model_url` |
| `completeMesh(params)` | `POST /mesh/complete` | Mesh completion / repair |
| `decimateMesh(params)` | `POST /mesh/decimate` | Retopology / face-count reduction |
| `meshUV(params)` | `POST /mesh/uv` | Re-unwrap UVs, remapping textures / rig / animations; also returns a UV layout preview |
| `printAutofix(params)` | `POST /mesh/print-autofix` | Printability check (free), with optional repair (10 credits when it produces a new model); check result in `output.printable` |
| `createSegmentMaskSession(params)` | `POST /mesh/segment-mask/sessions` | Open a chat session that draws a segmentation mask for an image; see [Interactive segmentation masks](#interactive-segmentation-masks) |
| `sendSegmentMaskMessage(sessionId, content, opts?)` | `POST /mesh/segment-mask/sessions/{session_id}/messages` | Send one instruction; the reply is text or a new mask version |
| `getSegmentMaskSession(sessionId)` | `GET /mesh/segment-mask/sessions/{session_id}` | Fetch the session with all its masks and messages |
| `finishSegmentMaskSession(sessionId, { mask_version }?)` | `POST /mesh/segment-mask/sessions/{session_id}/finish` | Pick a mask version, close the session and settle its credits |

### Animation

| Method | Endpoint | Description |
| --- | --- | --- |
| `rigCheck(params)` | `POST /animations/rig-check` | Detect whether a model is riggable |
| `rigModel(params)` | `POST /animations/rig` | Attach a skeleton (sends `RigModel.V3_0` when `model` is unset) |
| `retargetAnimation(params)` | `POST /animations/retarget` | Apply preset animations |

### Chat

| Method | Endpoint | Description |
| --- | --- | --- |
| `createChatCompletion(params, opts?)` | `POST /openai/chat/completions` | Chat with a language model; see [Chat with language models](#chat-with-language-models) |
| `streamChatCompletion(params, opts?)` | `POST /openai/chat/completions` | Same, streamed; returns the assembled reply |
| `listChatModels()` | `GET /openai/models` | List the language models available |

### Utility

| Method | Endpoint | Description |
| --- | --- | --- |
| `getTask(taskId)` | `GET /tasks/{task_id}` | Fetch a task snapshot |
| `listTasks(taskIds)` | `POST /tasks/list` | Batch-query up to 100 tasks; returns `tasks` keyed by task_id plus the `missed` IDs |
| `waitForTask(taskId, opts?)` | — | Poll until terminal state |
| `run(fn, params, waitOpts?)` | — | `waitForTask(fn(params))` combo |
| `uploadFile(blob, opts?)` | `POST /files` | Upload a raw file and get a `file_token` |
| `uploadLargeFile(blob, opts?)` | `POST /files/presign` + PUT | Upload straight to storage; recommended over 60 MB |
| `presignUpload(format)` | `POST /files/presign` | Reserve a `file_token` and a storage URL to PUT to |
| `getBalance()` | `GET /account/balance` | Account credit balance |
| `getUsage(opts?)` | `GET /account/usage` | Credits consumed per task, newest first (`limit` up to 200, `offset`) |
| `getUsageHistory(opts)` | `GET /account/usage/history` | Per-task usage in a time window of up to 31 days, with amounts and labels; cursor-paged |
| `downloadModel(task)` | — | Download the primary model URL to an `ArrayBuffer` |

`verifyWebhook` lives in the Node-only `@vastai/tripo-sdk/webhooks` entry point; see [Webhooks](#webhooks).

---

## Passing images / files

Every endpoint that takes an image or model accepts it through an `input`
field. A bare string is forwarded untouched so the server can infer what it
is:

```js
'https://example.com/hero.png'          // a public URL
'8f2a4c...'                             // a file_token from uploadFile()
previousTaskId                          // reuse an earlier task's output
```

Pass an object when you'd rather be explicit:

```js
{ file_token: '8f2a4c...' }
{ url: 'https://example.com/a.png' }
{ object: { bucket: 'tripo-data', key: 'uploads/abc.png' } }
```

Upload a local buffer / Blob to get a `file_token`:

```js
import { readFile } from 'node:fs/promises';

const buffer = await readFile('./hero.png');
const { file_token } = await client.uploadFile(buffer, {
  filename: 'hero.png',
  contentType: 'image/png',
});

const taskId = await client.imageToModel({ input: file_token, model: 'v3.1-20260211' });
```

Chaining tasks needs no download-and-reupload round trip — pass the upstream
`task_id` straight in:

```js
const imageId = await client.textToImage({
  prompt: 'a low-poly wooden treasure chest',
  model: ImageModel.SEEDREAM_V5,
});
await client.waitForTask(imageId);

const modelId = await client.imageToModel({
  input: imageId,
  model: ModelVersion.P2,
});
```

### Large files and external models

`uploadFile` sends the file through the API server. For files over 60 MB, use
`uploadLargeFile`, which uploads it straight to storage. Storage needs the
exact size up front, so it takes a `Blob` or buffer rather than a stream; in
Node 20+, `fs.openAsBlob` reads the file from disk without loading it into
memory. Then `importModel` turns an external model into a task that the
post-processing endpoints accept:

```js
import { openAsBlob } from 'node:fs';

const { file_token } = await client.uploadLargeFile(await openAsBlob('./character.fbx'), { format: 'fbx' });

const importId = await client.importModel({ input: file_token });
await client.waitForTask(importId);
const rigId = await client.rigModel({ input: importId });
```

`format` defaults to the extension of `file.name` when you pass a `File`.

### Interactive segmentation masks

A mask session lets you describe in plain language how an image should be split into parts, review the mask, and ask for changes. The chosen mask then drives `segmentMesh`:

```js
import { SegmentMaskReplyType } from '@vastai/tripo-sdk';

const session = await client.createSegmentMaskSession({ image: imageToken });

let version;
try {
  // Drawing a mask usually takes 30–90 seconds.
  const reply = await client.sendSegmentMaskMessage(session.session_id, 'Split the base and the posts into separate parts', {
    onProgress: (text) => console.log(text),
  });
  if (reply.type === SegmentMaskReplyType.MASK) version = reply.mask_version;
} finally {
  // Always finish the session, even after an error: that is what settles the bill.
  const result = await client.finishSegmentMaskSession(session.session_id, { mask_version: version ?? null });
  console.log('credits charged:', result.charged_credits);
}

// The session ID works as the reference image once a version was picked.
if (version) {
  const segmentId = await client.segmentMesh({ input: modelId, ref_image: session.session_id });
}
```

Opening a session holds 200 credits. Finishing charges 15 per mask plus 4 per turn, at most 200, and releases the rest; pass `null` as the version to close without picking a mask. A session is limited to 8 masks, 20 turns and 20 minutes. Messages wait up to 300 seconds regardless of a shorter client timeout, and are never resent automatically after an ambiguous failure. At the mask or turn limit the reply type is `limit_reached` and the session is already settled; finishing it again just returns the same result.

### Labelling tasks

Every method that creates a v3 task accepts `metadata` (string key/value pairs) and `external_task_id` (your own ID). Both come back unchanged in task queries, webhooks and `getUsageHistory`, which makes it easy to match Tripo tasks to your own records:

```js
const taskId = await client.textToModel({
  prompt: 'a wooden chair',
  metadata: { project: 'demo' },
  external_task_id: 'order-1024',
});
```

They are labels only: `external_task_id` does not deduplicate submissions.

---

## End-to-end pipeline: game-ready character

```js
import {
  TripoClient, Animation, ModelVersion, RigModel, RigSpec, TaskStatus,
} from '@vastai/tripo-sdk';

const client = new TripoClient();

// 1. Image → 3D (low-poly P series topology, mobile/game friendly)
const modelId = await client.imageToModel({
  input: 'https://example.com/hero.png',
  model: ModelVersion.P2,
  face_limit: 5000,
  texture: true,
});
await client.waitForTask(modelId);

// 2. Verify skeleton compatibility
const checkId = await client.rigCheck({ input: modelId });
const check   = await client.waitForTask(checkId);
if (!check.output.riggable) throw new Error('Model is not riggable');

// 3. Attach skeleton (Mixamo-compatible bones → drop into Unity/Unreal)
const rigId = await client.rigModel({
  input: modelId,
  model: RigModel.V3_0,
  rig_type: check.output.rig_type,
  spec: RigSpec.MIXAMO,
});
await client.waitForTask(rigId);

// 4. Bake preset locomotion animations
const animId = await client.retargetAnimation({
  input: rigId,
  animations: [Animation.IDLE, Animation.WALK, Animation.RUN],
  out_format: 'glb',
});
const anim = await client.waitForTask(animId);

console.log('Animated GLB URLs:', anim.output.model_urls);
```

---

## Error handling

```js
import {
  TripoAPIError, TripoChatError, TripoTaskError, TripoTimeoutError, TripoRequestError,
} from '@vastai/tripo-sdk';

try {
  const id   = await client.textToModel({ prompt: 'a chair' });
  const task = await client.waitForTask(id, { timeoutMs: 5 * 60_000 });
  // task.output.model_url ...
} catch (err) {
  if (err instanceof TripoAPIError) {
    console.error(`API error ${err.code}: ${err.message} — ${err.suggestion} (request_id=${err.requestId})`);
  } else if (err instanceof TripoChatError) { // only from the chat methods
    console.error(`Chat error ${err.code}: ${err.message}`);
  } else if (err instanceof TripoTaskError) {
    console.error(`Task ${err.task.task_id} failed:`, err.errorMessage);
  } else if (err instanceof TripoTimeoutError) {
    console.error(`Gave up after ${err.timeoutMs}ms — task ${err.taskId}`);
  } else if (err instanceof TripoRequestError) {
    console.error(`Transport failure: HTTP ${err.status}`, err.body);
  } else {
    throw err;
  }
}
```

Cancel a poll with an `AbortController`:

```js
const ac = new AbortController();
setTimeout(() => ac.abort(), 30_000);
await client.waitForTask(id, { signal: ac.signal });
```

---

### Retries and duplicate submissions

Task-creation calls are billed per submission, so the SDK never replays a
request the server may already have accepted. A failure is retried only when
it proves the request was never processed — the connection was refused, DNS
failed, or the server answered `429` / `503`. Ambiguous failures (a reset
mid-flight, a timeout, `500` / `502` / `504`) end the call immediately for
non-idempotent requests, while idempotent reads keep retrying as before.

When a task-creation call fails ambiguously, the error is flagged so you can
tell "definitely failed" apart from "unknown":

```js
try {
  await client.imageToImage(params);
} catch (err) {
  if (err instanceof TripoRequestError && err.indeterminate) {
    // The submission may have gone through. Check listTasks() rather
    // than resubmitting.
    throw err;
  }
  // Definitely failed; safe to retry yourself.
}
```

Reconcile against your task list before resubmitting; retrying blindly is
what causes double charges.

## Webhooks

Instead of polling, Tripo can POST `task.completed`, `task.failed` and
`balance.low` events to an endpoint configured in the console. Verify each
delivery against the endpoint's signing secret (`whsec_…`) before acting on
it, and pass the raw body exactly as received. The verifier uses
`node:crypto`, so it ships in a separate Node-only entry point:

```js
import express from 'express';
import { verifyWebhook, WebhookHeader, WebhookEventType, TripoWebhookSignatureError } from '@vastai/tripo-sdk/webhooks';

const app = express();
app.post('/tripo', express.raw({ type: 'application/json' }), (req, res) => {
  let event;
  try {
    event = verifyWebhook(req.body, req.get(WebhookHeader.SIGNATURE), process.env.TRIPO_WEBHOOK_SECRET);
  } catch (err) {
    if (err instanceof TripoWebhookSignatureError) return res.sendStatus(400);
    throw err;
  }
  if (event.type === WebhookEventType.TASK_COMPLETED) console.log(event.data.output?.model_url);
  res.sendStatus(200);
});
```

`verifyWebhook` also rejects deliveries whose timestamp is more than 5 minutes
from now, to stop replays. Failed deliveries are retried, so use the
`Tripo-Webhook-Delivery` header (`WebhookHeader.DELIVERY`) to drop duplicates.

## Chat with language models

`createChatCompletion` and `streamChatCompletion` talk to language models from OpenAI, Anthropic, Google and others through Tripo's OpenAI-compatible endpoint, paid with the same credits. `listChatModels` lists the models available.

```js
const messages = [
  { role: 'system', content: 'You write prompts for a 3D generator.' },
  { role: 'user', content: 'A prompt for a treasure chest, please.' },
];
const reply = await client.streamChatCompletion(
  { model: 'gpt-4.1-mini', messages, max_completion_tokens: 512 }, // any ID from listChatModels
  { onChunk: (chunk) => process.stdout.write(chunk.choices[0]?.delta.content ?? '') }
);
console.log(`\n${reply.usage.total_tokens} tokens, task ${reply.task_id}`);

// To continue, append the reply and the next question.
messages.push(reply.choices[0].message, { role: 'user', content: 'Make it low-poly.' });
```

Messages can carry images, and the model can call your functions:

```js
const messages = [{
  role: 'user',
  content: [
    { type: 'text', text: 'Generate a chair like this one.' },
    { type: 'image_url', image_url: { url: 'https://example.com/chair.png' } },
  ],
}];
const tools = [{
  type: 'function',
  function: {
    name: 'generate_model',
    description: 'Generate a 3D model from a text prompt',
    parameters: { type: 'object', properties: { prompt: { type: 'string' } }, required: ['prompt'] },
  },
}];
const reply = await client.createChatCompletion({ model: 'gpt-4.1-mini', messages, tools });
const { message } = reply.choices[0];
messages.push(message);
for (const call of message.tool_calls ?? []) {
  const result = await runTool(call.function.name, call.function.arguments); // arguments is JSON text and may be invalid
  messages.push({ role: 'tool', tool_call_id: call.id, content: result });
}
const answer = await client.createChatCompletion({ model: 'gpt-4.1-mini', messages, tools });
```

- **Billing** is by tokens, reasoning tokens included. The credits for `max_completion_tokens` (4096 if unset) are reserved up front and the unused part is released, so a low balance can reject a request that would have cost little; a smaller limit reserves less. Set too low, a reasoning model may use it up before writing any text.
- **Time limits**: the server ends `createChatCompletion` after 60 seconds and `streamChatCompletion` after 300, so stream long replies. Stopping a stream early doesn't cancel the charge for what was generated.
- **Images and files** go in user messages only. `image_url` takes a public URL or a `data:` URI, a `file` part a `data:` URI; `file_token`s don't work here. A request can be up to 4 MiB.
- **Labels** (`metadata`, `external_task_id`) are not supported. Use the reply's `task_id` to find the call in your usage records.
- **Errors** are `TripoChatError`, whose `code` is a string.

You can also point any OpenAI client at `<base URL>/openai` with your Tripo API key.

## OpenAI-compatible image API

Tripo also serves image generation and editing over the OpenAI Images API
protocol, at `<base URL>/openai` (for example
`https://openapi.tripo3d.ai/v3/openai`). This SDK doesn't wrap it; use the
official `openai` package with your Tripo API key instead:

```js
import OpenAI from 'openai';

const openai = new OpenAI({ apiKey: process.env.TRIPO_API_KEY, baseURL: 'https://openapi.tripo3d.ai/v3/openai' });
const result = await openai.images.generate({ model: 'gpt-image-2.5-flare', prompt: 'a cute baby sea otter on a rock' });
console.log(result.data[0].url);
```

Only `gpt-image-2`, `gpt-image-2.5-flare` and `gpt-image-2.5-sunburst` are
accepted. Images come back as signed URLs, never `b64_json`, and there is no
`usage` field; billing is the same as `textToImage` / `imageToImage`.

## Constants

```js
import {
  TaskStatus, Animation, RigType, RigSpec,
  ModelVersion, OutputFormat, TextureFormat,
} from '@vastai/tripo-sdk';

TaskStatus.SUCCESS         // 'success'
Animation.WALK             // 'preset:walk'
RigType.BIPED              // 'biped'
RigSpec.MIXAMO             // 'mixamo'
ModelVersion.H3_1                    // 'v3.1-20260211'
ModelVersion.P2                      // 'P2-20260801'
ImageModel.SEEDREAM_V5               // 'seedream_v5'
ImageModel.CHAT_IMAGE_2_5_SUNBURST   // 'chat_image_2.5_sunburst'
OutputFormat.FBX           // 'FBX'
```

### 3D generation models

| Constant | Value | Notes |
| --- | --- | --- |
| `ModelVersion.H3_5` | `v3.5-20261108` | Latest flagship: highest detail, up to 2M triangles, and the only model that accepts `upscale`. Rejects `quad` and `smart_low_poly` |
| `ModelVersion.H3_1` | `v3.1-20260211` | High precision; also outputs quads and smart low-poly. `textToModel`, `imageToModel` and `multiviewToModel` send it when `model` is unset |
| `ModelVersion.H3_0` | `v3.0-20250812` | Stable, advanced features |
| `ModelVersion.P1` | `P1-20260311` | Low-poly, clean topology |
| `ModelVersion.P2` | `P2-20260801` | Next-gen P series, native quad output |

`quad` is accepted by H3.1, H3.0 and `ModelVersion.P2` — sending it with `ModelVersion.P1` returns a `400`. P1 also rejects `smart_low_poly`, `generate_parts`, and `geometry_quality`. Enabling `quad` also forces the output format to **FBX** instead of GLB, so derive the file extension from `model_url` rather than assuming `.glb` — use `modelFilename(downloaded, name)` for that.

### Texture, rigging and post-processing models

| Constant | Used by | Notes |
| --- | --- | --- |
| `TextureVersion.V3_5` / `V3_0` / `S1_0` | `texture_version` on the generation endpoints, `model` on `textureModel` | Server default V3.5; V3.0 now runs as V3.5; S1.0 is the newest texture model and accepts only `standard` quality |
| `RigModel.V1_0` / `V2_5` / `V3_0` | `rigModel` | `rigModel` sends `V3_0` when `model` is unset. Only V3.0 accepts `RigType.OTHERS` and the `actorcore` / `unity` / `unreal` / `vrm` specs |
| `DecimateModel.V1_0` / `V2_0` / `V3_0` / `V4_0` | `decimateMesh` | Server default V2.0; `smart_uv` requires V3.0 or V4.0 |
| `SegmentModel.V2` | `segmentMesh` | Server default |
| `CompletionMode.AI_COMPLETION` / `QUICK_CAP` | `completeMesh` | AI completion (default) or a fast cap of open boundaries |
| `FbxPreset.BLENDER` / `MAX_3DS` / `MIXAMO` / `BAKE_SCALE` | `convertModel` | FBX compatibility profile |
| `ScaleMode.FACTOR` / `HEIGHT` / `LONGEST_SIDE` | `convertModel` | Send together with `scale_value`: a multiplier, or a target size in **metres**. Cannot be combined with the older `scale_factor` |
| `TexturePackaging.EMBEDDED` / `ZIP` | `convertModel` | FBX output only: textures embedded in the file (default), or a ZIP holding the FBX and its texture folder |
| `SegmentationMode.PART` / `COLOR` | `segmentMesh` | Split by part (default) or by color region; color needs `prompt` and no reference image |

Re-texturing takes a nested `texture_prompt`. `text`, `image` and `images` are mutually exclusive, and `style_image` only goes with `text`:

```js
await client.textureModel({
  input: modelId,
  model: TextureVersion.V3_5,
  texture_prompt: { text: 'weathered red paint' },
});
```

The old top-level `text_prompt`, `image_prompt` and `style_image` fields are deprecated. The API ignores them at the top level, so `textureModel` moves them into `texture_prompt` for you; they will be removed in 1.0.

### Image generation models

Used by `textToImage` and `imageToImage`.

| Constant | Value | Notes |
| --- | --- | --- |
| `ImageModel.SEEDREAM_V5` | `seedream_v5` | Strongest editing, style transfer, multi-image fusion |
| `ImageModel.BANANA` | `banana` | Fast |
| `ImageModel.BANANA_PRO` | `banana_pro` | Higher quality |
| `ImageModel.BANANA2` | `banana2` | Latest fast option |
| `ImageModel.CHAT_IMAGE_2` | `chat_image_2` | Best quality |
| `ImageModel.CHAT_IMAGE_2_5_FLARE` | `chat_image_2.5_flare` | 2.5 speed tier |
| `ImageModel.CHAT_IMAGE_2_5_SUNBURST` | `chat_image_2.5_sunburst` | 2.5 fidelity tier |

A few parameters are model-specific: `quality` is accepted only by `chat_image_2` and the 2.5 models (other models reject the request), `background` only by the 2.5 models, and `aspect_ratio` only by the banana models — seedream and chat_image size their output through `size` instead.

`chat_image_1` and `chat_image_1.5` are omitted: they were retired on 2026-10-23 and 2026-12-01.

Every constant is a plain string — you can also pass raw literals if you
prefer (the SDK never re-validates the value against the enum).

---

## Running the examples

```bash
export TRIPO_API_KEY="tsk_..."

node examples/text-to-model.js "a wooden treasure chest"
node examples/image-to-model.js ./hero.png
node examples/rig-and-animate.js https://example.com/hero.png
```

Each example saves the result GLB to the current directory.

---

## Development

```bash
npm test           # native node --test runner, fully hermetic (mocked fetch)
```

The source tree is intentionally small:

```
src/
  index.js         # public exports
  client.js        # TripoClient — all API methods
  http.js          # fetch wrapper with retry + envelope parsing
  chat.js          # event-stream parsing for chat
  segment-mask.js  # event-stream parsing for mask sessions
  errors.js        # error hierarchy
  constants.js     # enums (TaskStatus, Animation, …)
  utils.js         # helpers (file descriptor coercion, sleep, compact)
types/
  index.d.ts       # public TypeScript declarations
examples/          # runnable end-to-end demos
test/              # node --test suite
```

---

## Reference

- API docs: https://developers.tripo3d.ai/en/docs/introduction
- API base URL (global): `https://openapi.tripo3d.ai/v3`
- API base URL (China): `https://openapi.tripo3d.com/v3`

---

## License

MIT — see `LICENSE`.

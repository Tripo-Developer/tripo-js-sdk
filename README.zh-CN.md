# @vastai/tripo-sdk

[English](./README.md) · **简体中文**

Tripo 官方轻量 **JavaScript / TypeScript SDK**，用于访问 [Tripo3D v3 API](https://developers.tripo3d.com/zh/docs/introduction) —— 覆盖 AI 3D 生成的完整能力：文生 3D、图生 3D、多视角生 3D、重贴图、网格编辑、自动绑骨与动画重定向。

- **零运行时依赖**，直接使用平台内置 `fetch`。
- 支持 Node.js ≥ 18、Bun、Deno 以及现代浏览器 / edge runtime。
- ESM 优先，内置完整 TypeScript 类型声明（`types/`）。
- 对瞬态网络错误 / 5xx 自动重试。
- 一等的错误层级（`TripoAPIError`、`TripoTaskError`……）。
- 内置 `waitForTask()` 轮询器，支持进度回调与超时取消。
- 与 [`tripo3d-sdk-rust`](../tripo3d-sdk-rust)、[`tripo3d-sdk-go`](../tripo3d-sdk-go) 是同源姊妹 SDK —— API 能力一致，各自遵循语言惯例。

> 国内 Base URL：`https://openapi.tripo3d.com/v3`  
> 海外 Base URL：`https://openapi.tripo3d.ai/v3`  
> 本 SDK 面向 **v3** REST 接口，**不是**旧的 `/v2/openapi/task` 接口。  
> 可通过 `baseUrl` 选择区域（见[客户端参数](#客户端参数)）。

---

## 安装

```bash
npm install @vastai/tripo-sdk
# 或
pnpm add @vastai/tripo-sdk
# 或
yarn add @vastai/tripo-sdk
```

先在 [Tripo 控制台](https://platform.tripo3d.com/) 创建 API Key，并作为环境变量导出（海外请使用 [platform.tripo3d.ai](https://platform.tripo3d.ai/)）：

```bash
export TRIPO_API_KEY="tsk_..."
```

> **安全提示**：请务必把 API Key 放在环境变量或密钥管理器中，**不要**硬编码到源码或提交到代码仓库。

## 快速开始

```js
import { TripoClient, ModelVersion } from '@vastai/tripo-sdk';

const client = new TripoClient(); // 默认读取 process.env.TRIPO_API_KEY

const taskId = await client.textToModel({
  prompt: '一只可爱的红熊猫，抱着一根竹子',
  model: ModelVersion.H3_1,
  texture: true,
  pbr: true,
  texture_quality: 'detailed',
});

const task = await client.waitForTask(taskId, {
  pollingIntervalMs: 2000,
  onProgress: (t) => console.log(`${t.status} — ${t.progress ?? 0}%`),
});

console.log('模型下载地址：', task.output.model_url);
console.log('预览渲染图：',   task.output.rendered_image_url);
```

> ⚠️ 下载链接有效期很短，过期后重新查询任务即可刷新；文件本身会在创建约 **7 天后被删除**（以 `files_expire_at` 为准），请及时下载备份。可以直接用 `client.downloadModel(task)` 把主模型抓取到 `ArrayBuffer`。

---

## 客户端参数

```ts
new TripoClient({
  apiKey?: string,                          // 默认读取 TRIPO_API_KEY 环境变量
  baseUrl?: string,                         // 国内：https://openapi.tripo3d.com/v3 · 海外：https://openapi.tripo3d.ai/v3
  fetch?: typeof globalThis.fetch,          // 可注入自定义 fetch（如 undici）
  timeoutMs?: number,                       // 单次请求超时，默认 60 秒
  retries?: number,                         // 5xx / 网络错误的额外重试次数，默认 2
  userAgent?: string,
  defaultHeaders?: Record<string, string>,
});
```

---

## API 一览

所有生成类方法都返回一个 `task_id`（`string`），随后可以用 `waitForTask()`（或 `client.run(fn, params)`）等待任务终态结果。

### 3D 生成

| 方法 | 端点 | 说明 |
| --- | --- | --- |
| `textToModel(params)` | `POST /generation/text-to-model` | 文本 → 3D 模型 |
| `imageToModel(params)` | `POST /generation/image-to-model` | 单图 → 3D 模型 |
| `multiviewToModel(params)` | `POST /generation/multiview-to-model` | 2–4 个视角（用 `views` 按角度指定，或用 `inputs` 按 [front, left, back, right] 顺序）→ 3D 模型 |
| `textToImage(params)` | `POST /generation/text-to-image` | 文生概念图 |
| `imageToImage(params)` | `POST /generation/image-to-image` | 图片风格转换 / 编辑 |
| `imageToMultiview(params)` | `POST /generation/image-to-multiview` | 单图 → 4 视角图集 |
| `editMultiview(params)` | `POST /generation/edit-multiview` | 编辑已生成的多视角图集 |
| `imageToSplat(params)` | `POST /generation/image-to-splat` | 单图 → 3D 高斯泼溅（`.splat`） |
| `imageToDepth(params)` | `POST /generation/image-to-depth` | 单图 → 深度图；结果在 `output.depth_image_url` |

### 模型后处理

| 方法 | 端点 | 说明 |
| --- | --- | --- |
| `textureModel(params)` | `POST /models/texture` | 为已有模型重新贴图，用 `texture_prompt` 描述要求 |
| `convertModel(params)` | `POST /models/convert` | 转换为 GLTF / FBX / OBJ / STL / USDZ / 3MF |
| `importModel(params)` | `POST /models/import` | 导入外部 GLB / GLTF / FBX / OBJ / STL，供后处理接口使用（免费） |
| `segmentMesh(params)` | `POST /mesh/segment` | 语义分割 |
| `smartSegment(params)` | `POST /mesh/smartsegment` | 从图片（`SegType.IMAGE`）或 GLB（`SegType.MODEL`，须传 `transform`）一键分割；结果在 `output.seg_model_url` |
| `completeMesh(params)` | `POST /mesh/complete` | 网格补全 / 修复 |
| `decimateMesh(params)` | `POST /mesh/decimate` | 减面 / 重拓扑 |
| `meshUV(params)` | `POST /mesh/uv` | 重新展 UV，并映射原有贴图 / 骨骼 / 动画；额外返回 UV 布局预览图 |
| `printAutofix(params)` | `POST /mesh/print-autofix` | 检查可打印性（免费），可选自动修复（产出新模型时收 10 积分）；检查结果在 `output.printable` |
| `createSegmentMaskSession(params)` | `POST /mesh/segment-mask/sessions` | 建立会话，用对话为图片画分割 Mask；见[对话式分割 Mask](#对话式分割-mask) |
| `sendSegmentMaskMessage(sessionId, content, opts?)` | `POST /mesh/segment-mask/sessions/{session_id}/messages` | 发送一条指令，返回文字回复或新一版 Mask |
| `getSegmentMaskSession(sessionId)` | `GET /mesh/segment-mask/sessions/{session_id}` | 查询会话及其全部 Mask 和对话记录 |
| `finishSegmentMaskSession(sessionId, { mask_version }?)` | `POST /mesh/segment-mask/sessions/{session_id}/finish` | 选定 Mask 版本，结束会话并结算积分 |

### 动画

| 方法 | 端点 | 说明 |
| --- | --- | --- |
| `rigCheck(params)` | `POST /animations/rig-check` | 检查模型是否可绑骨、推荐骨骼类型 |
| `rigModel(params)` | `POST /animations/rig` | 自动绑骨（未设置 `model` 时发送 `RigModel.V3_0`） |
| `retargetAnimation(params)` | `POST /animations/retarget` | 应用预设动画 |

### 对话

| 方法 | 端点 | 说明 |
| --- | --- | --- |
| `createChatCompletion(params, opts?)` | `POST /openai/chat/completions` | 与大语言模型对话；见[与大语言模型对话](#与大语言模型对话) |
| `streamChatCompletion(params, opts?)` | `POST /openai/chat/completions` | 同上，流式输出，最后返回拼好的完整回复 |
| `listChatModels()` | `GET /openai/models` | 列出可用的大语言模型 |

### 工具

| 方法 | 端点 | 说明 |
| --- | --- | --- |
| `getTask(taskId)` | `GET /tasks/{task_id}` | 查询单个任务 |
| `listTasks(taskIds)` | `POST /tasks/list` | 批量查询最多 100 个任务；返回以 task_id 为键的 `tasks` 和查不到的 `missed` |
| `waitForTask(taskId, opts?)` | — | 轮询直到任务进入终态 |
| `run(fn, params, waitOpts?)` | — | `waitForTask(fn(params))` 组合调用 |
| `uploadFile(blob, opts?)` | `POST /files` | 上传文件，返回 `file_token` |
| `uploadLargeFile(blob, opts?)` | `POST /files/presign` + PUT | 直接上传到存储；超过 60 MB 时推荐使用 |
| `presignUpload(format)` | `POST /files/presign` | 预留 `file_token` 和用于 PUT 的存储地址 |
| `getBalance()` | `GET /account/balance` | 查询账户余额 |
| `getUsage(opts?)` | `GET /account/usage` | 按任务列出积分消耗，最新的在前（`limit` 最大 200，可用 `offset` 翻页） |
| `getUsageHistory(opts)` | `GET /account/usage/history` | 查询最长 31 天内每个任务的用量，含金额和标签，游标翻页 |
| `downloadModel(task)` | — | 把任务的主模型 URL 抓取为 `ArrayBuffer` |

`verifyWebhook` 在仅限 Node 的 `@vastai/tripo-sdk/webhooks` 入口里，见 [Webhook](#webhook)。

---

## 传入图片 / 文件

所有接收图片或模型的接口都通过 `input` 字段传入。裸字符串会原样透传，由服务端推断它是什么：

```js
'https://example.com/hero.png'          // 公开 URL
'8f2a4c...'                             // uploadFile() 返回的 file_token
previousTaskId                          // 复用上游任务的产物
```

如果想写得更明确，也可以传对象：

```js
{ file_token: '8f2a4c...' }
{ url: 'https://example.com/a.png' }
{ object: { bucket: 'tripo-data', key: 'uploads/abc.png' } }
```

上传本地文件 → 拿到 `file_token`：

```js
import { readFile } from 'node:fs/promises';

const buffer = await readFile('./hero.png');
const { file_token } = await client.uploadFile(buffer, {
  filename: 'hero.png',
  contentType: 'image/png',
});

const taskId = await client.imageToModel({
  input: file_token,
  model: 'v3.1-20260211',
});
```

任务串联无需下载再上传，直接把上游 `task_id` 传进去即可：

```js
const imageId = await client.textToImage({
  prompt: '一个低面数木质藏宝箱',
  model: ImageModel.SEEDREAM_V5,
});
await client.waitForTask(imageId);

const modelId = await client.imageToModel({
  input: imageId,
  model: ModelVersion.P2,
});
```

### 大文件与外部模型

`uploadFile` 会让文件经过 API 服务器中转。超过 60 MB 的文件请用 `uploadLargeFile`，它把文件直接传到存储。存储需要预先知道确切大小，所以它接收 `Blob` 或 buffer，不接收流；在 Node 20+ 中，`fs.openAsBlob` 可以从磁盘读取文件而不必整个载入内存。之后用 `importModel` 把外部模型变成一个任务，后处理接口就能直接使用它：

```js
import { openAsBlob } from 'node:fs';

const { file_token } = await client.uploadLargeFile(await openAsBlob('./character.fbx'), { format: 'fbx' });

const importId = await client.importModel({ input: file_token });
await client.waitForTask(importId);
const rigId = await client.rigModel({ input: importId });
```

传入 `File` 时，`format` 默认取 `file.name` 的扩展名。

### 对话式分割 Mask

在会话里用自然语言描述图片怎么分部件，查看生成的 Mask，不满意就继续提要求。选定的 Mask 可以直接用于 `segmentMesh`：

```js
import { SegmentMaskReplyType } from '@vastai/tripo-sdk';

const session = await client.createSegmentMaskSession({ image: imageToken });

let version;
try {
  // 画一张 Mask 通常需要 30–90 秒。
  const reply = await client.sendSegmentMaskMessage(session.session_id, '把底座和立柱分成不同部件', {
    onProgress: (text) => console.log(text),
  });
  if (reply.type === SegmentMaskReplyType.MASK) version = reply.mask_version;
} finally {
  // 出错时也务必结束会话，结束时才会结算积分。
  const result = await client.finishSegmentMaskSession(session.session_id, { mask_version: version ?? null });
  console.log('实扣积分:', result.charged_credits);
}

// 选定版本后，会话 ID 可以直接作为参考图。
if (version) {
  const segmentId = await client.segmentMesh({ input: modelId, ref_image: session.session_id });
}
```

建会话会预扣 200 积分。结束时按每张 Mask 15 积分 + 每轮 4 积分结算，最多 200，其余退回；版本传 `null` 表示不选 Mask 直接结束。每个会话最多 8 张 Mask、20 轮、20 分钟。即使客户端超时设得更短，发消息也会最多等待 300 秒；结果不明的失败不会自动重发。达到张数或轮次上限时，回复类型是 `limit_reached`，会话此时已经结算，再次结束只会返回相同结果。

### 给任务打标签

所有创建 v3 任务的方法都支持 `metadata`（字符串键值对）和 `external_task_id`（你自己的 ID）。任务查询、webhook 和 `getUsageHistory` 会原样返回它们，方便与自己的系统对账：

```js
const taskId = await client.textToModel({
  prompt: '一把木椅',
  metadata: { project: 'demo' },
  external_task_id: 'order-1024',
});
```

它们只是标签：`external_task_id` 不会对重复提交去重。

---

## 端到端流水线：游戏就绪角色

`image-to-model → rig-check → rig → retarget`：

```js
import {
  TripoClient, Animation, ModelVersion, RigModel, RigSpec, TaskStatus,
} from '@vastai/tripo-sdk';

const client = new TripoClient();

// 1. 图生 3D（P1 系列有干净的低面拓扑，移动端 / 游戏友好）
const modelId = await client.imageToModel({
  input: 'https://example.com/hero.png',
  model: ModelVersion.P2,
  face_limit: 5000,
  texture: true,
});
await client.waitForTask(modelId);

// 2. 检查是否可绑骨
const checkId = await client.rigCheck({ input: modelId });
const check   = await client.waitForTask(checkId);
if (!check.output.riggable) throw new Error('该模型不可绑骨');

// 3. 自动绑骨（Mixamo 命名 → 可直接导入 Unity / Unreal）
const rigId = await client.rigModel({
  input: modelId,
  model: RigModel.V3_0,
  rig_type: check.output.rig_type,
  spec: RigSpec.MIXAMO,
});
await client.waitForTask(rigId);

// 4. 烘焙预设动画
const animId = await client.retargetAnimation({
  input: rigId,
  animations: [Animation.IDLE, Animation.WALK, Animation.RUN],
  out_format: 'glb',
});
const anim = await client.waitForTask(animId);

console.log('带动画的 GLB URLs：', anim.output.model_urls);
```

**开发者小贴士：**
- 绑骨前**务必**先调 `rigCheck`，可以拿到推荐的 `rig_type` 并避免直接调 `rig` 失败。
- 轮询频率建议 **2s** 一次，**不要超过 1 次/秒**，否则可能被限流。
- Unity / Unreal 使用 `spec: 'mixamo'`；自建流水线用 `spec: 'tripo'`。
- 一次 `retarget` 最多传 **5 个** 预设动画。

---

## 错误处理

```js
import {
  TripoAPIError, TripoChatError, TripoTaskError, TripoTimeoutError, TripoRequestError,
} from '@vastai/tripo-sdk';

try {
  const id   = await client.textToModel({ prompt: '一把椅子' });
  const task = await client.waitForTask(id, { timeoutMs: 5 * 60_000 });
  // task.output.model_url ...
} catch (err) {
  if (err instanceof TripoAPIError) {
    // 业务层错误：code、message、suggestion 与后端一致；联系技术支持时请附上 requestId
    console.error(`API 错误 ${err.code}：${err.message} — ${err.suggestion}（request_id=${err.requestId}）`);
  } else if (err instanceof TripoChatError) {
    // 只有对话方法会抛出
    console.error(`对话错误 ${err.code}：${err.message}`);
  } else if (err instanceof TripoTaskError) {
    // 任务进入 failed / cancelled / banned 等终态
    console.error(`任务 ${err.task.task_id} 失败：`, err.errorMessage);
  } else if (err instanceof TripoTimeoutError) {
    console.error(`任务 ${err.taskId} 在 ${err.timeoutMs}ms 内未完成`);
  } else if (err instanceof TripoRequestError) {
    // 网络 / 传输层错误（重试后仍失败）
    console.error(`传输错误 HTTP ${err.status}`, err.body);
  } else {
    throw err;
  }
}
```

用 `AbortController` 取消轮询：

```js
const ac = new AbortController();
setTimeout(() => ac.abort(), 30_000);
await client.waitForTask(id, { signal: ac.signal });
```

### 常见错误码

| code | 含义 | 建议 |
| --- | --- | --- |
| `0` | 成功 | — |
| `1xxx` | 参数 / 认证错误 | 检查 `apiKey` 与请求 payload |
| `2010` | 积分不足 | 前往控制台充值 |
| `429` | 请求过于频繁 | 降低并发或延长轮询间隔 |
| `5xx` | 服务端错误 | SDK 会自动重试，仍失败请稍后再试 |

---

### 重试与重复提交

任务创建接口按提交次数计费,因此 SDK 绝不会重放一个服务端可能已经收下的请求。只有在**能证明请求从未被处理**时才重试——连接被拒绝、DNS 解析失败,或服务端明确返回 `429` / `503`。而语义不明的失败(发送途中连接被重置、超时、`500` / `502` / `504`)会让非幂等请求立即失败;幂等的读请求则照常重试。

任务创建失败且状态不明时,错误上会带标记,让你能区分"确定失败"和"状态不确定":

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

此时应先去任务列表核对,不要盲目重发——盲目重试正是重复扣费的根源。

## Webhook

除了轮询，也可以在控制台配置一个地址，让 Tripo 主动推送 `task.completed`、`task.failed` 和 `balance.low` 事件。处理前先用该地址的签名密钥（`whsec_…`）校验每次推送，并且必须传入原样收到的请求体。校验依赖 `node:crypto`，所以放在单独的、仅限 Node 的入口里：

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

`verifyWebhook` 还会拒绝时间戳与当前时间相差超过 5 分钟的推送，以防重放。推送失败会重试，所以请用 `Tripo-Webhook-Delivery` 请求头（`WebhookHeader.DELIVERY`）去重。

## 与大语言模型对话

`createChatCompletion` 和 `streamChatCompletion` 通过 Tripo 的 OpenAI 兼容接口调用 OpenAI、Anthropic、Google 等厂商的大语言模型，用同一份积分付费。可用模型用 `listChatModels` 查询。

```js
const messages = [
  { role: 'system', content: '你为 3D 生成器写提示词。' },
  { role: 'user', content: '写一条宝箱的提示词。' },
];
const reply = await client.streamChatCompletion(
  { model: 'gpt-4.1-mini', messages, max_completion_tokens: 512 }, // any ID from listChatModels
  { onChunk: (chunk) => process.stdout.write(chunk.choices[0]?.delta.content ?? '') }
);
console.log(`\n${reply.usage.total_tokens} tokens, task ${reply.task_id}`);

// 继续对话时，把回复和下一个问题追加进去。
messages.push(reply.choices[0].message, { role: 'user', content: '改成低多边形风格。' });
```

消息里可以带图片，模型也可以调用你的函数：

```js
const messages = [{
  role: 'user',
  content: [
    { type: 'text', text: '照这张图生成一把椅子。' },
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
  const result = await runTool(call.function.name, call.function.arguments); // arguments 是 JSON 文本，可能不合法
  messages.push({ role: 'tool', tool_call_id: call.id, content: result });
}
const answer = await client.createChatCompletion({ model: 'gpt-4.1-mini', messages, tools });
```

- **计费**：按 token 计费，推理 token 也算。请求开始时会按 `max_completion_tokens`（未设置时为 4096）预扣积分，用不完的部分会退回。所以余额较低时，实际花费很少的请求也可能被拒绝，调小这个值可以减少预扣。但设得太小，推理模型可能还没输出文字就用完了额度。
- **时限**：`createChatCompletion` 最长 60 秒，`streamChatCompletion` 最长 300 秒，长回复请用流式。提前中断流式请求，已生成的部分仍会计费。
- **图片和文件**：只能放在 user 消息里。`image_url` 接受公网 URL 或 `data:` URI，`file` 片段 只接受 `data:` URI，都不支持 `file_token`。请求体最大 4 MiB。
- **标签**：不支持 `metadata` 和 `external_task_id`。可以用返回的 `task_id` 在用量记录里找到这次调用。
- **错误**：类型是 `TripoChatError`，其中的 `code` 是字符串。

也可以把任意 OpenAI 客户端指向 `<base URL>/openai`，用你的 Tripo API Key 调用。

## OpenAI 兼容的图像接口

Tripo 还按 OpenAI Images API 协议提供文生图和图生图，地址是 `<base URL>/openai`（例如 `https://openapi.tripo3d.com/v3/openai`）。本 SDK 不封装这部分，直接用官方的 `openai` 包加上你的 Tripo API Key 即可：

```js
import OpenAI from 'openai';

const openai = new OpenAI({ apiKey: process.env.TRIPO_API_KEY, baseURL: 'https://openapi.tripo3d.com/v3/openai' });
const result = await openai.images.generate({ model: 'gpt-image-2.5-flare', prompt: '一只趴在礁石上的小海獭' });
console.log(result.data[0].url);
```

只接受 `gpt-image-2`、`gpt-image-2.5-flare` 和 `gpt-image-2.5-sunburst` 三个模型名。图片一律以加签 URL 返回，不返回 `b64_json`，也没有 `usage` 字段；计费与 `textToImage` / `imageToImage` 相同。

## 常量枚举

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

所有常量都是普通字符串 —— 也可以直接传原始字面量，SDK 不会强制校验。

### 任务状态

| 状态 | 说明 |
| --- | --- |
| `queued` | 排队中 |
| `running` | 运行中 |
| `success` | 成功 |
| `failed` | 失败 |
| `cancelled` | 已取消 |
| `banned` | 已封禁 |
| `expired` | 已过期 |

### 内置预设动画

`preset:idle`、`preset:walk`、`preset:run`、`preset:jump`、`preset:dive`、`preset:climb`、`preset:slash`、`preset:shoot`、`preset:hurt`、`preset:fall`、`preset:turn`、`preset:quadruped:walk`、`preset:hexapod:walk`、`preset:octopod:walk`、`preset:serpentine:march`、`preset:aquatic:march`。

### 模型系列（`model` 参数）

| 常量 | 值 | 适用场景 |
| --- | --- | --- |
| `ModelVersion.H3_5` | `v3.5-20261108` | 最新旗舰，细节最好，三角面上限 200 万，也是唯一支持 `upscale` 的模型。不支持 `quad` 和 `smart_low_poly` |
| `ModelVersion.H3_1` | `v3.1-20260211` | 高精度版本，也支持四边面与智能低模。`textToModel`、`imageToModel`、`multiviewToModel` 在未传 `model` 时自动使用它 |
| `ModelVersion.H3_0` | `v3.0-20250812` | H3 上一版本 |
| `ModelVersion.P1`   | `P1-20260311`   | 干净低面拓扑，游戏 / 移动端友好 |
| `ModelVersion.P2`   | `P2-20260801`   | 新一代 P 系列，原生四边面输出 |

`quad` 只有 H3.1、H3.0 和 `ModelVersion.P2` 支持，传给 `ModelVersion.P1` 会返回 `400`。P1 同样不支持 `smart_low_poly`、`generate_parts` 和 `geometry_quality`。

另外，开启 `quad` 会把输出格式强制为 **FBX** 而非 GLB，所以请从 `model_url` 推导扩展名，不要假定是 `.glb` —— 用 `modelFilename(downloaded, name)` 即可。

### 贴图、绑骨与后处理模型

| 常量 | 用于 | 说明 |
| --- | --- | --- |
| `TextureVersion.V3_5` / `V3_0` / `S1_0` | 生成接口的 `texture_version`、`textureModel` 的 `model` | 服务端默认 V3.5；传 V3.0 也按 V3.5 执行；S1.0 是最新的贴图模型，只支持 `standard` 质量 |
| `RigModel.V1_0` / `V2_5` / `V3_0` | `rigModel` | 未设置 `model` 时 `rigModel` 会发送 `V3_0`。只有 V3.0 支持 `RigType.OTHERS` 以及 `actorcore` / `unity` / `unreal` / `vrm` 骨骼规范 |
| `DecimateModel.V1_0` / `V2_0` / `V3_0` / `V4_0` | `decimateMesh` | 服务端默认 V2.0；`smart_uv` 只能配合 V3.0 或 V4.0 |
| `SegmentModel.V2` | `segmentMesh` | 服务端默认版本 |
| `CompletionMode.AI_COMPLETION` / `QUICK_CAP` | `completeMesh` | AI 补全（默认）或快速封口 |
| `FbxPreset.BLENDER` / `MAX_3DS` / `MIXAMO` / `BAKE_SCALE` | `convertModel` | FBX 兼容性预设 |
| `ScaleMode.FACTOR` / `HEIGHT` / `LONGEST_SIDE` | `convertModel` | 须与 `scale_value` 同时传：倍数，或以**米**为单位的目标尺寸。不能与旧参数 `scale_factor` 同用 |
| `TexturePackaging.EMBEDDED` / `ZIP` | `convertModel` | 仅限 FBX 输出：贴图嵌在文件里（默认），或输出一个包含 FBX 和贴图目录的 ZIP |
| `SegmentationMode.PART` / `COLOR` | `segmentMesh` | 按部件拆分（默认）或按颜色区域拆分；按颜色时必须传 `prompt`，且不能带参考图 |

重新贴图使用嵌套的 `texture_prompt`。`text`、`image`、`images` 三者互斥，`style_image` 只能和 `text` 搭配：

```js
await client.textureModel({
  input: modelId,
  model: TextureVersion.V3_5,
  texture_prompt: { text: 'weathered red paint' },
});
```

旧的顶层字段 `text_prompt`、`image_prompt`、`style_image` 已废弃。服务端会忽略顶层的这几个字段，所以 `textureModel` 会自动把它们移进 `texture_prompt`；1.0 版会删除。

### 生图模型（`model` 参数）

用于 `textToImage` 与 `imageToImage`。

| 常量 | 值 | 说明 |
| --- | --- | --- |
| `ImageModel.SEEDREAM_V5` | `seedream_v5` | 最强编辑、风格迁移与多图融合 |
| `ImageModel.BANANA` | `banana` | 快速 |
| `ImageModel.BANANA_PRO` | `banana_pro` | 更高质量 |
| `ImageModel.BANANA2` | `banana2` | 最新快速选项 |
| `ImageModel.CHAT_IMAGE_2` | `chat_image_2` | 质量最佳 |
| `ImageModel.CHAT_IMAGE_2_5_FLARE` | `chat_image_2.5_flare` | 2.5 系列速度档 |
| `ImageModel.CHAT_IMAGE_2_5_SUNBURST` | `chat_image_2.5_sunburst` | 2.5 系列精修档 |

部分参数是分模型的：`quality` 仅 `chat_image_2` 和两个 2.5 模型支持（其它模型传入会直接报错），`background` 仅两个 2.5 模型支持，`aspect_ratio` 仅 banana 系列支持 —— seedream 和 chat_image 请改用 `size` 控制出图尺寸。

`chat_image_1` 与 `chat_image_1.5` 未收录：它们已分别于 2026-10-23 和 2026-12-01 下线。

---

## 运行示例

```bash
export TRIPO_API_KEY="tsk_..."

# 文生 3D
node examples/text-to-model.js "一个木质藏宝箱"

# 图生 3D（本地文件 或 URL 都可）
node examples/image-to-model.js ./hero.png
node examples/image-to-model.js https://example.com/hero.jpg

# 端到端角色：图生 3D → 绑骨 → 动画重定向
node examples/rig-and-animate.js https://example.com/hero.png
```

每个示例都会把结果 GLB 保存到当前目录。

---

## 开发

```bash
npm test           # 使用 node --test，完全 hermetic（mock fetch，无需真实 API Key）
```

源码结构：

```
src/
  index.js         # 公共导出
  client.js        # TripoClient —— 所有 API 方法
  http.js          # fetch 封装（重试 + envelope 解析）
  chat.js          # 对话的事件流解析
  segment-mask.js  # 分割会话的事件流解析
  errors.js        # 错误层级
  constants.js     # 枚举（TaskStatus、Animation……）
  utils.js         # 工具函数（文件描述符归一化、sleep、compact）
types/
  index.d.ts       # 公共 TypeScript 声明
examples/          # 端到端示例
test/              # node --test 用例集
```

---

## 相关链接

- API 文档：https://developers.tripo3d.com/zh/docs/introduction
- API 端点（国内）：`https://openapi.tripo3d.com/v3`
- API 端点（海外）：`https://openapi.tripo3d.ai/v3`

---

## FAQ

**Q：SDK 支持浏览器 / edge runtime 吗？**
支持。SDK 使用平台内置 `fetch`，在 Node ≥ 18、Bun、Deno、Cloudflare Workers、Vercel Edge 等环境都可以直接 `import` 使用。浏览器中请注意跨域问题 —— 推荐通过自建后端代理调用，避免把 API Key 暴露给前端。

**Q：SDK 会自动帮我做限流吗？**
不会。SDK 只在网络 / 5xx / 429（含 `Retry-After`）时做**指数退避重试**。如果你要发起大量并发请求，请自行加并发控制（如 `p-limit`）。

**Q：接口新增了参数怎么办？**
所有方法的 `params` 类型都是 `[key: string]: any`，未定义的字段会**直接透传**给 API，不需要等 SDK 升级。

**Q：可以只做 CommonJS 项目吗？**
本 SDK 是 ESM-only。CommonJS 项目可以用动态 `import()`：
```js
const { TripoClient } = await import('@vastai/tripo-sdk');
```

---

## 许可协议

MIT —— 见 `LICENSE`。

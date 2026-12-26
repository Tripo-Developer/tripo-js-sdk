/**
 * Hermetic tests for the endpoints and parameters added in 0.6.0.
 */

import { test } from 'node:test';
import assert from 'node:assert/strict';

import {
  TripoClient,
  TripoAPIError,
  TripoRequestError,
  DepthKind,
  ModelVersion,
  ScaleMode,
  SegmentMaskReplyType,
  SegmentationMode,
  TexturePackaging,
} from '../src/index.js';

/** Client whose fetch records calls and answers from `handler(path, body, callIndex)`. */
function setup(handler, options = {}) {
  const calls = [];
  const fetch = async (input, init = {}) => {
    const url = new URL(String(input));
    const call = {
      route: `${init.method ?? 'GET'} ${url.pathname.replace('/v3', '')}`,
      query: Object.fromEntries(url.searchParams),
      body: init.body ? JSON.parse(init.body) : undefined,
    };
    calls.push(call);
    const result = await handler(call, calls.length, init);
    return result instanceof Response ? result : Response.json({ code: 0, data: result });
  };
  return { calls, c: new TripoClient({ apiKey: 'k', baseUrl: 'https://api.test/v3', fetch, retries: 0, ...options }) };
}

/** An event-stream response that delivers `text` in small chunks. */
function sse(text) {
  const bytes = new TextEncoder().encode(text);
  const stream = new ReadableStream({
    start(controller) {
      for (let i = 0; i < bytes.length; i += 7) controller.enqueue(bytes.slice(i, i + 7));
      controller.close();
    },
  });
  return new Response(stream, { headers: { 'Content-Type': 'text/event-stream; charset=utf-8' } });
}

test('new endpoints and parameters POST their payloads', async () => {
  const { c, calls } = setup(() => ({ task_id: 't' }));
  await c.imageToDepth({ input: 'file_img', kind: DepthKind.COLOR, process_res: 1008 });
  await c.printAutofix({ input: 't1', max_size_3d_printer: 100, autofix_3d_printer: true });
  await c.convertModel({
    input: 't1',
    format: 'FBX',
    scale_mode: ScaleMode.HEIGHT,
    scale_value: 0.2,
    texture_packaging: TexturePackaging.ZIP,
  });
  await c.segmentMesh({ input: 't1', segmentation_mode: SegmentationMode.COLOR, prompt: 'by color' });
  await c.textToModel({
    prompt: 'cat',
    model: ModelVersion.H3_5,
    upscale: true,
    metadata: { team: 'art' },
    external_task_id: 'order-1',
  });
  assert.deepEqual(
    calls.map(({ route, body }) => [route, body]),
    [
      ['POST /generation/image-to-depth', { input: 'file_img', kind: 'color', process_res: 1008 }],
      ['POST /mesh/print-autofix', { input: 't1', max_size_3d_printer: 100, autofix_3d_printer: true }],
      [
        'POST /models/convert',
        { input: 't1', format: 'FBX', scale_mode: 'height', scale_value: 0.2, texture_packaging: 'zip' },
      ],
      ['POST /mesh/segment', { input: 't1', segmentation_mode: 'color', prompt: 'by color' }],
      [
        'POST /generation/text-to-model',
        {
          prompt: 'cat',
          model: 'v3.5-20261108',
          upscale: true,
          metadata: { team: 'art' },
          external_task_id: 'order-1',
        },
      ],
    ]
  );
});

test('invalid params are rejected without calling the API', async () => {
  const { c, calls } = setup(() => assert.fail('unexpected request'));
  const convert = { input: 't', format: 'STL' };
  const color = { input: 't', segmentation_mode: 'color' };
  for (const [name, call] of Object.entries({
    'scale mode alone': () => c.convertModel({ ...convert, scale_mode: 'height' }),
    'scale value alone': () => c.convertModel({ ...convert, scale_value: 1 }),
    'scale mode and factor': () => c.convertModel({ ...convert, scale_mode: 'height', scale_value: 1, scale_factor: 2 }),
    'color without prompt': () => c.segmentMesh(color),
    'color with ref image': () => c.segmentMesh({ ...color, prompt: 'x', ref_image: 'file_m' }),
    'print without size': () => c.printAutofix({ input: 't' }),
    'depth without input': () => c.imageToDepth({}),
    'session without image': () => c.createSegmentMaskSession({}),
    'message without content': () => c.sendSegmentMaskMessage('s1', ' '),
    'finish with an undefined version': () => c.finishSegmentMaskSession('s1', { mask_version: undefined }),
    'finish with version 0': () => c.finishSegmentMaskSession('s1', { mask_version: 0 }),
    'history without end': () => c.getUsageHistory({ start_time: new Date() }),
  })) {
    await assert.rejects(call, TypeError, name);
  }
  assert.equal(calls.length, 0);
});

test('getUsageHistory sends the window and cursor', async () => {
  const page = { items: [{ task_id: 't1' }], has_more: false, next_cursor: null };
  const { c, calls } = setup(() => page);
  const result = await c.getUsageHistory({
    start_time: '2026-10-01T00:00:00+08:00',
    end_time: new Date('2026-10-02T00:00:00Z'),
    page_size: 50,
    cursor: 'c1',
  });
  assert.deepEqual(result, page);
  assert.deepEqual(calls[0].query, {
    start_time: '2026-10-01T00:00:00+08:00',
    end_time: '2026-10-02T00:00:00.000Z',
    page_size: '50',
    cursor: 'c1',
  });
});

test('segment mask session lifecycle', async () => {
  const { c, calls } = setup(({ route }) =>
    route.endsWith('/messages') ? { type: 'mask', assistant_reply: 'ok', mask_version: 1 } : { session_id: 's1' }
  );
  await c.createSegmentMaskSession({ image: 'file_img', auto_analyze: false });
  const reply = await c.sendSegmentMaskMessage('s1', 'split it');
  assert.equal(reply.type, SegmentMaskReplyType.MASK);
  await c.getSegmentMaskSession('s1');
  await c.finishSegmentMaskSession('s1', { mask_version: reply.mask_version });
  await c.finishSegmentMaskSession('s1');
  assert.deepEqual(
    calls.map(({ route, body }) => [route, body]),
    [
      ['POST /mesh/segment-mask/sessions', { image: 'file_img', auto_analyze: false }],
      ['POST /mesh/segment-mask/sessions/s1/messages', { content: 'split it' }],
      ['GET /mesh/segment-mask/sessions/s1', undefined],
      ['POST /mesh/segment-mask/sessions/s1/finish', { mask_version: 1 }],
      ['POST /mesh/segment-mask/sessions/s1/finish', {}],
    ]
  );
});

test('sendSegmentMaskMessage streams progress', async () => {
  const { c, calls } = setup(() =>
    sse(
      'event: progress\r\ndata: {"type":"progress","assistant_reply":"绘制中"}\r\n\r\n: ping\n\n' +
        'event: mask\ndata: {"type":"mask","assistant_reply":"ok","mask_version":2}\n\n'
    )
  );
  const progress = [];
  const reply = await c.sendSegmentMaskMessage('s1', 'go', { onProgress: (text) => progress.push(text) });
  assert.deepEqual(progress, ['绘制中']);
  assert.equal(reply.mask_version, 2);
  assert.deepEqual(calls[0].body, { content: 'go', stream: true });
});

test('sendSegmentMaskMessage reports stream failures', async () => {
  const onProgress = () => {};
  const failed = setup(() => sse('event: error\ndata: {"type":"error","code":1008,"message":"unavailable"}\n\n'));
  await assert.rejects(failed.c.sendSegmentMaskMessage('s1', 'go', { onProgress }), (err) => {
    assert.ok(err instanceof TripoAPIError);
    assert.equal(err.code, 1008);
    return true;
  });

  const cut = setup(() => sse('event: progress\ndata: {"type":"progress"}\n\n'));
  await assert.rejects(cut.c.sendSegmentMaskMessage('s1', 'go', { onProgress }), (err) => {
    assert.ok(err instanceof TripoRequestError);
    assert.equal(err.indeterminate, true);
    return true;
  });

  // An error answered before the stream starts is plain JSON.
  const rejected = setup(() => Response.json({ code: 1004, message: 'the session is closed' }, { status: 400 }));
  await assert.rejects(rejected.c.sendSegmentMaskMessage('s1', 'go', { onProgress }), TripoAPIError);
});

test('messages are not replayed after a 502, finishing is', async () => {
  const handler = (_call, n) => (n === 1 ? new Response('', { status: 502 }) : { session_id: 's1' });
  const message = setup(handler, { retries: 1 });
  await assert.rejects(message.c.sendSegmentMaskMessage('s1', 'go'), TripoRequestError);
  assert.equal(message.calls.length, 1);

  const finish = setup(handler, { retries: 1 });
  await finish.c.finishSegmentMaskSession('s1');
  assert.equal(finish.calls.length, 2);
});

test('messages outlast a short client timeout', async () => {
  const slow = (_call, _n, { signal }) =>
    new Promise((resolve, reject) => {
      const timer = setTimeout(() => resolve({ type: 'reply' }), 60);
      signal.addEventListener('abort', () => {
        clearTimeout(timer);
        reject(new DOMException('aborted', 'AbortError'));
      });
    });
  const { c } = setup(slow, { timeoutMs: 10 });
  await c.sendSegmentMaskMessage('s1', 'go');
  await assert.rejects(c.getSegmentMaskSession('s1'), /timed out/);
});

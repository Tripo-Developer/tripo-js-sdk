/**
 * Hermetic tests for the 0.5.0 endpoints, uploads to storage, model
 * downloads and webhook verification.
 */

import { test } from 'node:test';
import assert from 'node:assert/strict';

import {
  TripoClient,
  TripoRequestError,
  SegType,
  SmartSegmentGranularity,
  IDENTITY_TRANSFORM,
  MAX_USAGE_LIMIT,
} from '../src/index.js';
import {
  verifyWebhook,
  WebhookEventType,
  WebhookHeader,
  TripoWebhookSignatureError,
} from '../src/webhooks.js';

const API_KEY = 'tsk_test';
// Node 18 has no global File.
const File = globalThis.File ?? (await import('node:buffer')).File;

/** Fake fetch keyed by `METHOD host/path`; records every call with its raw init. */
function makeFetch(routes) {
  const calls = [];
  const fn = async (input, init = {}) => {
    const url = new URL(String(input));
    const method = (init.method ?? 'GET').toUpperCase();
    const headers = new Headers(init.headers);
    const body = typeof init.body === 'string' ? JSON.parse(init.body) : init.body;
    calls.push({ url, method, headers, body });
    const handler = routes[`${method} ${url.host}${url.pathname}`];
    if (!handler) return new Response(`no route: ${method} ${url}`, { status: 599 });
    const result = await handler({ url, headers, body });
    return result instanceof Response ? result : Response.json(result);
  };
  return { fn, calls };
}

const API = 'api.test/v3';
const client = (fetch) => new TripoClient({ apiKey: API_KEY, baseUrl: 'https://api.test/v3', fetch, retries: 0 });
const created = (id = 'task_new') => ({ code: 0, data: { task_id: id } });

test('imageToSplat, importModel and smartSegment POST their payloads', async () => {
  const { fn, calls } = makeFetch({
    [`POST ${API}/generation/image-to-splat`]: () => created(),
    [`POST ${API}/models/import`]: () => created(),
    [`POST ${API}/mesh/smartsegment`]: () => created(),
  });
  const c = client(fn);
  await c.imageToSplat({ input: 'file_img', model_seed: 7 });
  await c.importModel({ input: 'https://ex.com/a.fbx' });
  await c.smartSegment({
    seg_type: SegType.IMAGE,
    input: 'file_img',
    granularity: SmartSegmentGranularity.FINE,
    hint: 'sword',
  });
  await c.smartSegment({ seg_type: SegType.MODEL, input: 'file_glb', transform: IDENTITY_TRANSFORM });

  assert.deepEqual(
    calls.map((call) => call.body),
    [
      { input: 'file_img', model_seed: 7 },
      { input: 'https://ex.com/a.fbx' },
      { seg_type: 'image', input: 'file_img', granularity: 'fine', hint: 'sword' },
      { seg_type: 'model', input: 'file_glb', transform: [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1] },
    ]
  );
});

test('smartSegment rejects invalid params without calling the API', async () => {
  const { fn, calls } = makeFetch({});
  const c = client(fn);
  for (const params of [
    { input: 'file_x' },
    { seg_type: 'mesh', input: 'file_x' },
    { seg_type: 'image' },
    { seg_type: 'model', input: 'file_x' },
    { seg_type: 'model', input: 'file_x', transform: [1, 0, 0] },
  ]) {
    await assert.rejects(c.smartSegment(params), TypeError, JSON.stringify(params));
  }
  await assert.rejects(c.imageToSplat({}), TypeError);
  await assert.rejects(c.importModel({}), TypeError);
  assert.equal(calls.length, 0);
});

test('getUsage pages with limit and offset and validates them', async () => {
  const record = {
    task_id: 't1',
    type: 'animate_rig',
    status: 'success',
    credits_consumed: 25,
    created_at: '2026-10-20T09:35:19.372280Z',
  };
  const { fn, calls } = makeFetch({ [`GET ${API}/account/usage`]: () => ({ code: 0, data: [record] }) });
  const c = client(fn);

  assert.deepEqual(await c.getUsage({ limit: 5, offset: 10 }), [record]);
  assert.equal(calls[0].url.search, '?limit=5&offset=10');
  await c.getUsage();
  assert.equal(calls[1].url.search, '');

  for (const options of [{ limit: 0 }, { limit: MAX_USAGE_LIMIT + 1 }, { limit: 1.5 }, { offset: -1 }]) {
    await assert.rejects(c.getUsage(options), RangeError, JSON.stringify(options));
  }
  assert.equal(calls.length, 2);
});

test('uploadLargeFile presigns, then PUTs to storage without the API key', async () => {
  const { fn, calls } = makeFetch({
    [`POST ${API}/files/presign`]: () => ({
      code: 0,
      data: {
        presigned_url: 'https://bucket.s3.test/input/x.glb?X-Amz-Signature=abc',
        file_token: 'file_big',
        expires_in: 1800,
      },
    }),
    'PUT bucket.s3.test/input/x.glb': () => new Response(null, { status: 200 }),
  });
  const file = new File([new Uint8Array([1, 2, 3])], 'Character.GLB');

  assert.deepEqual(await client(fn).uploadLargeFile(file), { file_token: 'file_big' });
  const [presign, put] = calls;
  assert.deepEqual(presign.body, { format: 'glb' });
  assert.equal(put.method, 'PUT');
  assert.equal(put.url.search, '?X-Amz-Signature=abc');
  assert.equal(put.headers.get('Authorization'), null);
  assert.equal(put.headers.get('Content-Type'), 'application/octet-stream');
  assert.equal(put.body, file);
});

test('uploadLargeFile needs a sized body and a format', async () => {
  const { fn, calls } = makeFetch({});
  const c = client(fn);
  await assert.rejects(c.uploadLargeFile(new Uint8Array(3)), /format/);
  await assert.rejects(
    c.uploadLargeFile((async function* () {})(), { format: 'glb' }),
    /fs\.openAsBlob/
  );
  assert.equal(calls.length, 0);
});

test('uploadLargeFile surfaces storage errors', async () => {
  const { fn } = makeFetch({
    [`POST ${API}/files/presign`]: () => ({
      code: 0,
      data: { presigned_url: 'https://bucket.s3.test/x', file_token: 'file_big', expires_in: 1800 },
    }),
    'PUT bucket.s3.test/x': () => new Response('<Error><Code>AccessDenied</Code></Error>', { status: 403 }),
  });
  await assert.rejects(client(fn).uploadLargeFile(new Uint8Array(3), { format: '.glb' }), (err) => {
    assert.ok(err instanceof TripoRequestError);
    assert.equal(err.status, 403);
    assert.match(String(err.body), /AccessDenied/);
    return true;
  });
});

test('downloadModel does not send the API key to the download host', async () => {
  const { fn, calls } = makeFetch({
    'GET cdn.test/out/seg.glb': () => new Response(new Uint8Array([7, 8]), { headers: { 'Content-Type': 'model/gltf-binary' } }),
  });
  const downloaded = await client(fn).downloadModel({
    task_id: 't',
    type: 'smart_segment',
    status: 'success',
    output: { seg_model_url: 'https://cdn.test/out/seg.glb' },
  });
  assert.equal(downloaded.url, 'https://cdn.test/out/seg.glb');
  assert.deepEqual([...new Uint8Array(downloaded.data)], [7, 8]);
  assert.equal(calls[0].headers.get('Authorization'), null);
});

test('downloadModel reports expired files', async () => {
  const { fn, calls } = makeFetch({});
  const task = { task_id: 't1', type: 'text_to_model', status: 'success' };
  assert.equal(await client(fn).downloadModel(task), null);
  await assert.rejects(client(fn).downloadModel({ ...task, files_expired: true }), /t1 have expired/);
  assert.equal(calls.length, 0);
});

test('downloadModel retries once on a 5xx', async () => {
  let attempts = 0;
  const { fn } = makeFetch({
    'GET cdn.test/m.glb': () => (++attempts === 1 ? new Response('busy', { status: 503 }) : new Response('ok')),
  });
  const downloaded = await client(fn).downloadModel({ output: { model_url: 'https://cdn.test/m.glb' } });
  assert.equal(attempts, 2);
  assert.equal(new TextDecoder().decode(downloaded.data), 'ok');
});

// Signed with: printf '%s' "1714992000.<body>" | openssl dgst -sha256 -hmac whsec_test_secret
const SECRET = 'whsec_test_secret';
const BODY =
  '{"id":"task_abc123:task.completed","type":"task.completed","created_at":"2026-05-06T12:00:00Z","data":{"task_id":"task_abc123","type":"text_to_model","status":"success","output":{"model_url":"https://cdn.tripo3d.ai/output/model_pbr.glb"}}}';
const SIG = 'bcf3ecafcc87d73c1035ee9e31917393c8b15afcad1fba34b2fe4557db766b45';
const HEADER = `t=1714992000,v1=${SIG}`;
const at = (seconds) => ({ now: seconds * 1000 });

test('verifyWebhook accepts a valid signature from a string or bytes', () => {
  const event = verifyWebhook(BODY, HEADER, SECRET, at(1714992000 + 60));
  assert.equal(event.type, WebhookEventType.TASK_COMPLETED);
  assert.equal(event.data.output.model_url, 'https://cdn.tripo3d.ai/output/model_pbr.glb');

  assert.equal(verifyWebhook(Buffer.from(BODY), HEADER, SECRET, at(1714992000)).id, 'task_abc123:task.completed');
  assert.ok(verifyWebhook(BODY, `t=1714992000,v1=${'0'.repeat(64)},v1=${SIG}`, SECRET, at(1714992000)));
  assert.ok(verifyWebhook(BODY, HEADER, SECRET, { toleranceSeconds: Infinity }));
  assert.equal(WebhookHeader.SIGNATURE, 'Tripo-Webhook-Signature');
});

test('verifyWebhook rejects tampered, stale or malformed deliveries', () => {
  const cases = {
    'tampered body': [BODY.replace('success', 'failed'), HEADER, SECRET, at(1714992000)],
    'wrong secret': [BODY, HEADER, 'whsec_other', at(1714992000)],
    stale: [BODY, HEADER, SECRET, at(1714992000 + 301)],
    'from the future': [BODY, HEADER, SECRET, at(1714992000 - 301)],
    'no timestamp': [BODY, `v1=${SIG}`, SECRET, at(1714992000)],
    'no signature': [BODY, 't=1714992000', SECRET, at(1714992000)],
    'short signature': [BODY, 't=1714992000,v1=abcd', SECRET, at(1714992000)],
    'missing header': [BODY, undefined, SECRET, at(1714992000)],
    'shifted timestamp': [BODY, HEADER.replace('1714992000', '1714992001'), SECRET, at(1714992000)],
  };
  for (const [name, args] of Object.entries(cases)) {
    assert.throws(() => verifyWebhook(...args), TripoWebhookSignatureError, name);
  }
  assert.throws(() => verifyWebhook(BODY, HEADER, ''), TypeError);
  assert.throws(() => verifyWebhook(JSON.parse(BODY), HEADER, SECRET), TypeError);
});

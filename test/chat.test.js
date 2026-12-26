/** Hermetic tests for the chat endpoints. */

import { test } from 'node:test';
import assert from 'node:assert/strict';

import { TripoClient, TripoAPIError, TripoChatError, TripoRequestError, ChatErrorCode } from '../src/index.js';

const params = { model: 'm', messages: [{ role: 'user', content: 'hi' }] };
const reply = { id: 'c1', model: 'm', choices: [{ index: 0, message: { role: 'assistant', content: 'Hi' }, finish_reason: 'stop' }] };

function setup(handler, options = {}) {
  const calls = [];
  const fetch = async (input, init = {}) => {
    calls.push({ path: new URL(String(input)).pathname, body: init.body && JSON.parse(init.body) });
    return handler(init);
  };
  return { calls, c: new TripoClient({ apiKey: 'k', baseUrl: 'https://api.test/v3', fetch, retries: 1, ...options }) };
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
  return new Response(stream, { headers: { 'Content-Type': 'text/event-stream;charset=UTF-8', 'X-Tripo-Task-Id': 't1' } });
}

test('createChatCompletion sends the params and adds the task_id', async () => {
  const { c, calls } = setup(() => Response.json(reply, { headers: { 'X-Tripo-Task-Id': 't1' } }));
  const result = await c.createChatCompletion({ ...params, max_completion_tokens: 64, seed: undefined, stream: true });
  assert.deepEqual(result, { ...reply, task_id: 't1' });
  assert.deepEqual(calls, [{ path: '/v3/openai/chat/completions', body: { ...params, max_completion_tokens: 64 } }]);
});

test('streamChatCompletion passes chunks on and assembles the reply', async () => {
  const chunk = (delta, extra) => `data: ${JSON.stringify({ id: 'c1', created: 7, model: 'm', choices: [{ index: 0, delta, ...extra }] })}\n\n`;
  const usage = { prompt_tokens: 9, completion_tokens: 2, total_tokens: 11 };
  // Like the real server: a comment, a doubled blank line, and no blank line after [DONE].
  const events =
    ': keep-alive\n\n' +
    chunk({ role: 'assistant', reasoning_content: 'th' }) +
    chunk({ reasoning_content: 'ink', content: '你' }) +
    chunk({ content: '好' }) +
    chunk({ tool_calls: [{ index: 0, id: 'a', type: 'function', function: { name: 'f', arguments: '' } }] }) +
    chunk({ tool_calls: [{ index: 0, function: { arguments: '{"n":' } }] }) +
    chunk({ tool_calls: [{ index: 0, function: { arguments: '1}' } }, { index: 1, id: 'b', function: { name: 'g', arguments: '{}' } }] }) +
    chunk({}, { finish_reason: 'tool_calls' }) +
    `\ndata: ${JSON.stringify({ id: 'c1', created: 7, model: 'm', choices: [], usage })}\n\n`;
  for (const done of ['data: [DONE]\n', 'data: [DONE]']) {
    const { c, calls } = setup(() => sse(events + done));
    let text = '';
    let chunks = 0;
    const result = await c.streamChatCompletion(params, {
      onChunk: (part) => {
        text += part.choices[0]?.delta.content ?? '';
        chunks++;
      },
    });
    assert.equal(text, '你好');
    assert.equal(chunks, 8);
    assert.deepEqual(calls[0].body, { ...params, stream: true, stream_options: { include_usage: true } });
    assert.deepEqual(result.choices[0], {
      index: 0,
      finish_reason: 'tool_calls',
      message: {
        role: 'assistant',
        content: '你好',
        reasoning_content: 'think',
        tool_calls: [
          { id: 'a', type: 'function', function: { name: 'f', arguments: '{"n":1}' } },
          { id: 'b', type: 'function', function: { name: 'g', arguments: '{}' } },
        ],
      },
    });
    assert.equal(result.task_id, 't1');
    assert.deepEqual(result.usage, usage);
  }
});

test('streamChatCompletion reports failures', async () => {
  const failed = setup(() => sse('data: {"error":{"message":"boom","code":"upstream_error"}}\n\n'));
  await assert.rejects(failed.c.streamChatCompletion(params), (err) => {
    assert.ok(err instanceof TripoChatError);
    assert.equal(err.code, ChatErrorCode.UPSTREAM);
    assert.equal(err.status, 200);
    return true;
  });
  const cut = setup(() => sse('data: {"id":"c","choices":[]}\n\n'));
  await assert.rejects(cut.c.streamChatCompletion(params), (err) => err instanceof TripoRequestError && err.indeterminate);
});

test('chat errors are typed and retried only when it helps', async () => {
  for (const [status, error, expectedCalls] of [
    [429, { code: 'rate_limit_exceeded', message: 'slow' }, 2],
    [429, { code: 'insufficient_quota', message: 'empty' }, 1],
    [502, { code: 'upstream_error', message: 'bad' }, 1],
    [400, { type: 'invalid_request_error', param: 'metadata', message: 'unsupported parameter' }, 1],
  ]) {
    const { c, calls } = setup(() => Response.json({ error }, { status, headers: { 'Retry-After': '0', 'X-Request-Id': 'r1' } }));
    await assert.rejects(c.createChatCompletion(params), (err) => {
      assert.ok(err instanceof TripoChatError, String(err));
      assert.equal(err.code, error.code);
      assert.equal(err.param, error.param);
      assert.equal(err.status, status);
      assert.equal(err.requestId, 'r1');
      return true;
    });
    assert.equal(calls.length, expectedCalls, error.message);
  }
  // A bare 502 from a proxy says nothing about billing.
  const bare = setup(() => new Response('', { status: 502 }));
  await assert.rejects(bare.c.createChatCompletion(params), (err) => err instanceof TripoRequestError && err.indeterminate);
  // Errors raised before the chat handler use the regular envelope.
  const envelope = setup(() => Response.json({ code: 4001, message: 'No endpoint found' }, { status: 404 }));
  await assert.rejects(envelope.c.listChatModels(), TripoAPIError);
});

test('listChatModels returns the models; invalid params never reach the API', async () => {
  const models = [{ id: 'gpt-4.1-mini', object: 'model', created: 1, owned_by: 'openai' }];
  const { c, calls } = setup(() => Response.json({ object: 'list', data: models }));
  assert.deepEqual(await c.listChatModels(), models);
  for (const method of ['createChatCompletion', 'streamChatCompletion']) {
    await assert.rejects(c[method]({ messages: params.messages }), TypeError);
    await assert.rejects(c[method]({ model: 'm', messages: [] }), TypeError);
  }
  assert.equal(calls.length, 1);
});

test('chat outlasts a short client timeout', async () => {
  const slow = ({ signal }) =>
    new Promise((resolve, reject) => {
      const timer = setTimeout(() => resolve(Response.json(reply)), 60);
      signal.addEventListener('abort', () => {
        clearTimeout(timer);
        reject(new DOMException('aborted', 'AbortError'));
      });
    });
  const { c } = setup(slow, { timeoutMs: 10 });
  await c.createChatCompletion(params);
});

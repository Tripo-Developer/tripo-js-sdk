/** Reader for the event stream of `streamChatCompletion`. */

import { TripoRequestError } from './errors.js';
import { toChatError } from './http.js';

/**
 * Read chunks until `data: [DONE]`, passing each one to `onChunk`, and return
 * the assembled completion. Every event is a single data line; the last one
 * has no blank line after it.
 *
 * @param {ReadableStream<Uint8Array>} body
 * @param {(chunk: any) => void} [onChunk]
 * @returns {Promise<any>}
 */
export async function readChatStream(body, onChunk) {
  const reader = body.getReader();
  const decoder = new TextDecoder();
  const message = { role: 'assistant', content: null };
  const completion = { object: 'chat.completion', choices: [{ index: 0, message, finish_reason: null }] };
  let buffer = '';
  try {
    for (;;) {
      const { done, value } = await reader.read();
      buffer += done ? '\n' : decoder.decode(value, { stream: true });
      let end;
      while ((end = buffer.indexOf('\n')) >= 0) {
        const line = buffer.slice(0, end);
        buffer = buffer.slice(end + 1);
        const data = line.startsWith('data:') ? line.slice(5).trim() : '';
        if (!data) continue;
        if (data === '[DONE]') return completion;

        const chunk = JSON.parse(data);
        const error = toChatError(chunk, 200);
        if (error) throw error;
        for (const key of ['id', 'created', 'model', 'usage']) {
          if (chunk[key] != null) completion[key] = chunk[key];
        }
        const choice = chunk.choices?.[0];
        if (choice) {
          addDelta(message, choice.delta ?? {});
          if (choice.finish_reason) completion.choices[0].finish_reason = choice.finish_reason;
        }
        onChunk?.(chunk);
      }
      if (done) break;
    }
  } finally {
    reader.cancel().catch(() => {});
  }
  throw new TripoRequestError('The event stream ended early. What was generated may have been billed.', {
    status: 200,
    indeterminate: true,
  });
}

function addDelta(message, delta) {
  for (const key of ['content', 'reasoning_content']) {
    if (delta[key]) message[key] = (message[key] ?? '') + delta[key];
  }
  for (const fragment of delta.tool_calls ?? []) {
    message.tool_calls ??= [];
    const call = (message.tool_calls[fragment.index] ??= { id: '', type: 'function', function: { name: '', arguments: '' } });
    if (fragment.id) call.id = fragment.id;
    if (fragment.function?.name) call.function.name = fragment.function.name;
    call.function.arguments += fragment.function?.arguments ?? '';
  }
}

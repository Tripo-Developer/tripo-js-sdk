/** Reader for the event stream of `sendSegmentMaskMessage`. */

import { TripoAPIError, TripoRequestError } from './errors.js';

/**
 * Read server-sent events until the one that carries the final reply, passing
 * interim text to `onProgress`.
 *
 * @param {ReadableStream<Uint8Array>} body
 * @param {(assistantReply: string) => void} onProgress
 * @returns {Promise<any>}
 */
export async function readSegmentMaskStream(body, onProgress) {
  const reader = body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';
  let event = '';
  let data = '';
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      let end;
      while ((end = buffer.indexOf('\n')) >= 0) {
        const line = buffer.slice(0, end).replace(/\r$/, '');
        buffer = buffer.slice(end + 1);
        if (line.startsWith('event:')) event = line.slice(6).trim();
        else if (line.startsWith('data:')) data += line.slice(5).trim();
        else if (line === '' && data) {
          const payload = JSON.parse(data);
          if (event === 'error') {
            throw new TripoAPIError({
              code: payload.code,
              message: payload.message,
              suggestion: payload.suggestion,
              status: 200,
              requestId: payload.request_id,
            });
          }
          if (event !== 'progress') return payload;
          onProgress(payload.assistant_reply ?? '');
          event = '';
          data = '';
        }
      }
    }
  } finally {
    reader.cancel().catch(() => {});
  }
  throw new TripoRequestError(
    'The event stream ended without a result. Check the session with getSegmentMaskSession() before sending the message again.',
    { status: 200, indeterminate: true }
  );
}

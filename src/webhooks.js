/**
 * Webhook signature verification — Node.js only, since it relies on
 * `node:crypto`. Import it from the `@vastai/tripo-sdk/webhooks` subpath so
 * the main entry point stays usable in browsers.
 *
 *   import { verifyWebhook, WebhookHeader } from '@vastai/tripo-sdk/webhooks';
 *
 *   app.post('/tripo', express.raw({ type: 'application/json' }), (req, res) => {
 *     const event = verifyWebhook(req.body, req.get(WebhookHeader.SIGNATURE), secret);
 *     // …
 *   });
 */

import { createHmac, timingSafeEqual } from 'node:crypto';
import { TripoWebhookSignatureError } from './errors.js';

export { TripoWebhookSignatureError };

/** Headers Tripo sends with every webhook delivery. */
export const WebhookHeader = Object.freeze({
  /** `t=<unix seconds>,v1=<hex HMAC>`. */
  SIGNATURE: 'Tripo-Webhook-Signature',
  /** Unique per delivery; use it to drop duplicates, since failed deliveries are retried. */
  DELIVERY: 'Tripo-Webhook-Delivery',
  /** Repeats the event `type`. */
  EVENT: 'Tripo-Webhook-Event',
  /** Identifies the endpoint configured in the console. */
  ID: 'Tripo-Webhook-Id',
});

/** Webhook event `type` values. */
export const WebhookEventType = Object.freeze({
  TASK_COMPLETED: 'task.completed',
  TASK_FAILED: 'task.failed',
  BALANCE_LOW: 'balance.low',
});

/** How far, in seconds, the signature timestamp may drift from now by default. */
export const DEFAULT_WEBHOOK_TOLERANCE_SECONDS = 300;

/**
 * Check that `payload` — the raw, unmodified request body — was signed by
 * Tripo with the endpoint's signing secret (`whsec_…`), then parse it.
 *
 * Verify before acting on the event, and pass the body exactly as received:
 * re-serialising parsed JSON changes the bytes and breaks the signature.
 *
 * @param {string | Uint8Array} payload
 * @param {string | null | undefined} signatureHeader  Value of `WebhookHeader.SIGNATURE`.
 * @param {string} secret
 * @param {{ toleranceSeconds?: number, now?: number | Date }} [options]
 *   `toleranceSeconds` defaults to `DEFAULT_WEBHOOK_TOLERANCE_SECONDS`; pass
 *   `Infinity` to skip the replay check. `now` overrides the current time
 *   (epoch milliseconds or a Date), for tests.
 * @returns {import('./types.js').WebhookEvent}
 * @throws {TripoWebhookSignatureError}
 */
export function verifyWebhook(payload, signatureHeader, secret, options = {}) {
  if (!secret) throw new TypeError('verifyWebhook: `secret` is required.');
  if (typeof payload !== 'string' && !(payload instanceof Uint8Array)) {
    throw new TypeError('verifyWebhook: `payload` must be the raw body as a string, Buffer or Uint8Array.');
  }

  let timestamp;
  const signatures = [];
  for (const part of String(signatureHeader ?? '').split(',')) {
    const eq = part.indexOf('=');
    if (eq < 0) continue;
    const key = part.slice(0, eq).trim();
    const value = part.slice(eq + 1).trim();
    if (key === 't') timestamp = value;
    else if (key === 'v1' && /^[0-9a-f]{64}$/i.test(value)) signatures.push(Buffer.from(value, 'hex'));
  }
  if (!timestamp || !/^\d+$/.test(timestamp) || signatures.length === 0) {
    throw new TripoWebhookSignatureError(`malformed ${WebhookHeader.SIGNATURE} header`);
  }

  const expected = createHmac('sha256', secret).update(`${timestamp}.`).update(payload).digest();
  if (!signatures.some((sig) => timingSafeEqual(sig, expected))) {
    throw new TripoWebhookSignatureError('signature mismatch');
  }

  const tolerance = options.toleranceSeconds ?? DEFAULT_WEBHOOK_TOLERANCE_SECONDS;
  const nowMs = options.now instanceof Date ? options.now.getTime() : options.now ?? Date.now();
  const drift = nowMs / 1000 - Number(timestamp);
  if (Math.abs(drift) > tolerance) {
    throw new TripoWebhookSignatureError(`timestamp is ${Math.round(drift)}s away from now`);
  }

  const text = typeof payload === 'string' ? payload : new TextDecoder().decode(payload);
  return JSON.parse(text);
}

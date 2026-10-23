import type { Task, TripoWebhookSignatureError } from './index.js';

export { TripoWebhookSignatureError };

/** Headers Tripo sends with every webhook delivery. */
export const WebhookHeader: {
  /** `t=<unix seconds>,v1=<hex HMAC>`. */
  readonly SIGNATURE: 'Tripo-Webhook-Signature';
  /** Unique per delivery; use it to drop duplicates, since failed deliveries are retried. */
  readonly DELIVERY: 'Tripo-Webhook-Delivery';
  /** Repeats the event `type`. */
  readonly EVENT: 'Tripo-Webhook-Event';
  /** Identifies the endpoint configured in the console. */
  readonly ID: 'Tripo-Webhook-Id';
};

export const WebhookEventType: {
  readonly TASK_COMPLETED: 'task.completed';
  readonly TASK_FAILED: 'task.failed';
  readonly BALANCE_LOW: 'balance.low';
};

export const DEFAULT_WEBHOOK_TOLERANCE_SECONDS: 300;

interface WebhookEventBase {
  /** The task_id and event type, e.g. `'<task_id>:task.completed'`. */
  id: string;
  /** ISO 8601 timestamp. */
  created_at: string;
}

export interface TaskCompletedEvent extends WebhookEventBase {
  type: 'task.completed';
  data: Task;
}

export interface TaskFailedEvent extends WebhookEventBase {
  type: 'task.failed';
  data: Task & { error?: { code: number; message: string } };
}

export interface BalanceLowEvent extends WebhookEventBase {
  type: 'balance.low';
  data: { balance: number; threshold: number; [key: string]: any };
}

export type WebhookEvent = TaskCompletedEvent | TaskFailedEvent | BalanceLowEvent;

export interface VerifyWebhookOptions {
  /** Accepted clock drift; defaults to 300. Pass `Infinity` to skip the replay check. */
  toleranceSeconds?: number;
  /** Overrides the current time (epoch milliseconds or a Date), for tests. */
  now?: number | Date;
}

/**
 * Check that `payload` — the raw, unmodified request body — was signed by
 * Tripo with the endpoint's signing secret (`whsec_…`), then parse it.
 * Throws `TripoWebhookSignatureError` when verification fails.
 */
export function verifyWebhook(
  payload: string | Uint8Array,
  signatureHeader: string | null | undefined,
  secret: string,
  options?: VerifyWebhookOptions
): WebhookEvent;

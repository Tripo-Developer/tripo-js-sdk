/**
 * Error hierarchy for the Tripo3D SDK.
 *
 *   TripoError                — base class for all SDK errors
 *   ├── TripoRequestError     — transport/network/HTTP-status failures
 *   ├── TripoAPIError         — well-formed error responses (non-zero `code`)
 *   ├── TripoChatError        — errors of the chat endpoints (string `code`)
 *   ├── TripoTaskError        — task ended in `failed` / `cancelled` / `banned`
 *   ├── TripoTimeoutError     — waitForTask exceeded its timeout budget
 *   └── TripoWebhookSignatureError — a webhook delivery failed verification
 */

export class TripoError extends Error {
  constructor(message, options = {}) {
    super(message);
    this.name = 'TripoError';
    if (options.cause !== undefined) this.cause = options.cause;
  }
}

export class TripoRequestError extends TripoError {
  /**
   * @param {string} message
   * @param {{
   *   status?: number,
   *   statusText?: string,
   *   body?: unknown,
   *   cause?: unknown,
   *   indeterminate?: boolean,
   * }} [options]
   */
  constructor(message, { status, statusText, body, cause, indeterminate = false } = {}) {
    super(message, { cause });
    this.name = 'TripoRequestError';
    this.status = status;
    this.statusText = statusText;
    this.body = body;
    /**
     * True when the request may have been processed despite the failure.
     * Resubmitting a billed task-creation request in this state risks being
     * charged twice; reconcile against the task list first.
     */
    this.indeterminate = indeterminate;
  }
}

export class TripoAPIError extends TripoError {
  /**
   * @param {{ code: number, message?: string, suggestion?: string, status?: number, requestId?: string }} payload
   */
  constructor({ code, message, suggestion, status, requestId }) {
    let text = `Tripo API error (code=${code})`;
    if (message) text += `: ${message}`;
    if (suggestion) text += ` — ${suggestion}`;
    if (requestId) text += ` (request_id=${requestId})`;
    super(text);
    this.name = 'TripoAPIError';
    this.code = code;
    this.suggestion = suggestion;
    this.status = status;
    /** Identifies the failed request; quote it when contacting Tripo3D support. */
    this.requestId = requestId;
  }
}

/**
 * An error reported by the chat endpoints, which use the OpenAI error format
 * instead of the one behind `TripoAPIError`.
 */
export class TripoChatError extends TripoError {
  /**
   * @param {{ code?: string, type?: string, message?: string, param?: string, status?: number, requestId?: string }} payload
   */
  constructor({ code, type, message, param, status, requestId }) {
    let text = `Tripo chat error (${code ?? type}): ${message}`;
    if (param) text += ` (param=${param})`;
    if (requestId) text += ` (request_id=${requestId})`;
    super(text);
    this.name = 'TripoChatError';
    /** A string such as `'model_not_found'`; see `ChatErrorCode`. Some errors carry only a `type`. */
    this.code = code ?? undefined;
    this.type = type;
    /** The rejected request field, if any. */
    this.param = param ?? undefined;
    /** 200 when the model failed after streaming had started. */
    this.status = status;
    /** Identifies the failed request; quote it when contacting Tripo3D support. */
    this.requestId = requestId;
  }
}

export class TripoTaskError extends TripoError {
  /**
   * @param {import('./types.js').Task} task
   */
  constructor(task) {
    const detail = task.error_message ?? task.error_msg;
    super(
      `Task ${task.task_id} ended with status "${task.status}"` +
        (detail ? `: ${detail}` : '') +
        (task.error_code !== undefined ? ` (error_code=${task.error_code})` : '')
    );
    this.name = 'TripoTaskError';
    this.task = task;
    this.status = task.status;
    this.errorCode = task.error_code;
    this.errorMessage = detail;
  }
}

export class TripoTimeoutError extends TripoError {
  constructor(taskId, timeoutMs) {
    super(`Timed out after ${timeoutMs}ms waiting for task ${taskId}`);
    this.name = 'TripoTimeoutError';
    this.taskId = taskId;
    this.timeoutMs = timeoutMs;
  }
}

/** A webhook delivery failed signature verification; respond with an HTTP 4xx. */
export class TripoWebhookSignatureError extends TripoError {
  constructor(message) {
    super(`Webhook signature verification failed: ${message}`);
    this.name = 'TripoWebhookSignatureError';
  }
}

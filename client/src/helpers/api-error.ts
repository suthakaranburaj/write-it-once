import { messages } from '@/messages/messages';

const FIRST_SERVER_ERROR = 500;

/** An invalid field and what is wrong with it. `field` is in camelCase, with dots for nested fields. */
export type FieldProblem = { field: string; message: string };

type Details = { statusCode?: number | null; errors?: FieldProblem[]; requestId?: string | null; cause?: unknown };

/**
 * A failed request. Its message is safe to show to the user.
 * @words failure, status, problem, request
 */
export class ApiError extends Error {
  override readonly name = 'ApiError';
  /** null if there was no response. */
  readonly statusCode: number | null;
  readonly errors: FieldProblem[];
  /** The same id appears in the server log. */
  readonly requestId: string | null;

  constructor(message: string, { statusCode = null, errors = [], requestId = null, cause }: Details = {}) {
    super(message, { cause });
    this.statusCode = statusCode;
    this.errors = errors;
    this.requestId = requestId;
  }

  get isNetworkError(): boolean {
    return this.statusCode === null;
  }
}

/**
 * Returns an error message for the user. The text of a bug is never shown.
 * @words message, show, failure
 */
export function getErrorMessage(error: unknown): string {
  return error instanceof ApiError ? error.message : messages.common.unexpected;
}

/**
 * Like getErrorMessage, but also logs bugs to the browser console, where a developer can find them.
 * @words bug, catch, console, message
 */
export function reportProblem(error: unknown): string {
  if (!(error instanceof ApiError)) reportError(error);
  return getErrorMessage(error);
}

/**
 * Returns the first problem of each field, to show next to that field. Returns {} if the error isn't about fields.
 * @words form, validation, 422, input
 */
export function getFieldErrors(error: unknown): Record<string, string> {
  if (!(error instanceof ApiError)) return {};
  // fromEntries keeps the last entry of a key, so reversing the list keeps the first problem.
  return Object.fromEntries(error.errors.map(({ field, message }) => [field, message]).reverse()) as Record<
    string,
    string
  >;
}

/**
 * Checks whether the same request could succeed a moment later, because there was no response or the server had a
 * problem.
 * @words retry, repeat, offline, 503
 */
export function mayWorkLater(error: unknown): boolean {
  return error instanceof ApiError && (error.statusCode === null || error.statusCode >= FIRST_SERVER_ERROR);
}

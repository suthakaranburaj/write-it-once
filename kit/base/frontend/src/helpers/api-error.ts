import { messages } from '@/messages/messages';

const FIRST_SERVER_ERROR = 500;

/** A wrong field and what is wrong with it. `field` is in camelCase, with dots for a field inside another one. */
export type FieldProblem = { field: string; message: string };

type Details = { statusCode?: number | null; errors?: FieldProblem[]; requestId?: string | null; cause?: unknown };

/**
 * A request that did not work. Its message can be shown to the user.
 * @words failure, status, problem, request
 */
export class ApiError extends Error {
  override readonly name = 'ApiError';
  /** null when no answer came. */
  readonly statusCode: number | null;
  readonly errors: FieldProblem[];
  /** The same id is in the log of the server. */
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
 * Gives a text for the user. The text of a bug is never shown.
 * @words message, show, failure
 */
export function getErrorMessage(error: unknown): string {
  return error instanceof ApiError ? error.message : messages.common.unexpected;
}

/**
 * Like getErrorMessage. When the error is a bug, it also goes to the browser's console, where a developer finds it.
 * @words bug, catch, console, message
 */
export function reportProblem(error: unknown): string {
  if (!(error instanceof ApiError)) reportError(error);
  return getErrorMessage(error);
}

/**
 * Gives the first problem of each field, for showing it beside the field. {} when the error is not about fields.
 * @words form, validation, 422, input
 */
export function getFieldErrors(error: unknown): Record<string, string> {
  if (!(error instanceof ApiError)) return {};
  // The last one wins in fromEntries, so the first problem of a field has to come last.
  return Object.fromEntries(error.errors.map(({ field, message }) => [field, message]).reverse()) as Record<
    string,
    string
  >;
}

/**
 * Says whether the same request can work a moment later: no answer came, or the server had a problem.
 * @words retry, repeat, offline, 503
 */
export function mayWorkLater(error: unknown): boolean {
  return error instanceof ApiError && (error.statusCode === null || error.statusCode >= FIRST_SERVER_ERROR);
}

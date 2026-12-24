import type { Response } from 'express';
import { HTTP_STATUS } from '@/constants/http-status';
import type { StoredAnswer } from '@/database/request-key-store';
import { toSnakeKeys, toSnakeName } from '@/helpers/case-names';
import type { AppError, FieldProblem } from '@/helpers/errors';

type Answer = {
  statusCode: number;
  message: string;
  data: unknown;
  meta?: { limit: number; nextCursor: string | null };
  errors?: FieldProblem[];
};

/** The only place that writes a response body, so every response has the same shape. */
function send(response: Response, { statusCode, message, data, meta, errors = [] }: Answer): void {
  response.status(statusCode).json({
    success: statusCode < HTTP_STATUS.badRequest,
    status_code: statusCode,
    message,
    data: toSnakeKeys(data) ?? null,
    ...(meta && { meta: toSnakeKeys(meta) }),
    errors,
    request_id: response.req.id,
  });
}

/**
 * Sends a successful response.
 * @words reply, response, json, ok, 200
 */
export function sendSuccess(
  response: Response,
  { data, message, statusCode = HTTP_STATUS.ok }: { data: unknown; message: string; statusCode?: number },
): void {
  send(response, { statusCode, message, data });
}

/**
 * Sends the response for a newly created record.
 * @words reply, response, saved, 201
 */
export function sendCreated(response: Response, options: { data: unknown; message: string }): void {
  sendSuccess(response, { ...options, statusCode: HTTP_STATUS.created });
}

/**
 * Sends one page of a list. nextCursor is null on the last page.
 * @words reply, response, page, cursor, items
 */
export function sendList(
  response: Response,
  options: { items: unknown[]; message: string; limit: number; nextCursor: string | null },
): void {
  const { items, message, limit, nextCursor } = options;
  send(response, { statusCode: HTTP_STATUS.ok, message, data: items, meta: { limit, nextCursor } });
}

/**
 * Sends an error response. Reserved for the error handler: everywhere else, throw an AppError.
 * @words reply, response, error
 */
export function sendFailure(response: Response, error: AppError): void {
  const errors = error.errors.map(({ field, message }) => ({ field: toSnakeName(field), message }));
  send(response, { statusCode: error.statusCode, message: error.message, data: null, errors });
}

/**
 * Replays a stored response. Reserved for preventDuplicate.
 * @words reply, response, repeat, replay
 */
export function sendAgain(response: Response, { statusCode, body }: StoredAnswer): void {
  response.set('idempotent-replayed', 'true');
  response.status(statusCode).json({ ...(body as object), request_id: response.req.id });
}

/**
 * Sends a file that the browser saves under the given name. Use it in GET routes only: preventDuplicate stores JSON
 * responses, so repeating the request with the same key would end in a 409.
 * @words download, attachment, csv, export
 */
export function sendFile(
  response: Response,
  { content, fileName, contentType }: { content: string | Buffer; fileName: string; contentType: string },
): void {
  // Line breaks, quotes and slashes in the name could change the header or the folder.
  response.attachment(fileName.replace(/[\p{Cc}"/\\]+/gu, '-'));
  response.type(contentType).send(content);
}

/**
 * Picks the listed fields of a record, so that nothing else leaves the server. Missing values become null.
 * @words pick, fields, hide, safe, output
 */
export function toPublic<T extends object, K extends keyof T>(
  record: T,
  fields: readonly K[],
): { [P in K]: Exclude<T[P], undefined> | null } {
  const entries = fields.map((field) => [field, record[field] ?? null]);
  return Object.fromEntries(entries) as { [P in K]: Exclude<T[P], undefined> | null };
}

import type { Response } from 'express';
import { HTTP_STATUS } from '@/constants/http-status';
import { toSnakeKeys, toSnakeName } from '@/helpers/case-names';
import type { StoredAnswer } from '@/database/request-key-store';
import type { AppError, FieldProblem } from '@/helpers/errors';

type Answer = {
  statusCode: number;
  message: string;
  data: unknown;
  meta?: { limit: number; nextCursor: string | null };
  errors?: FieldProblem[];
};

/** The one place that writes an answer, so every answer has the same form. */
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
 * Answers a request that worked.
 * @words reply, response, json, ok, 200
 */
export function sendSuccess(
  response: Response,
  { data, message, statusCode = HTTP_STATUS.ok }: { data: unknown; message: string; statusCode?: number },
): void {
  send(response, { statusCode, message, data });
}

/**
 * Answers a request that made a new record.
 * @words reply, response, saved, 201
 */
export function sendCreated(response: Response, options: { data: unknown; message: string }): void {
  sendSuccess(response, { ...options, statusCode: HTTP_STATUS.created });
}

/**
 * Answers with one page of a list. nextCursor is null on the last page.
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
 * Answers with an error. Only the error handler uses it: everywhere else, throw an AppError.
 * @words reply, response, error
 */
export function sendFailure(response: Response, error: AppError): void {
  const errors = error.errors.map(({ field, message }) => ({ field: toSnakeName(field), message }));
  send(response, { statusCode: error.statusCode, message: error.message, data: null, errors });
}

/**
 * Sends an answer that was saved before. Only preventDuplicate uses it.
 * @words reply, response, repeat, replay
 */
export function sendAgain(response: Response, { statusCode, body }: StoredAnswer): void {
  response.set('idempotent-replayed', 'true');
  response.status(statusCode).json({ ...(body as object), request_id: response.req.id });
}

/**
 * Sends a file that the browser saves under the given name. Use it in GET routes: preventDuplicate keeps only JSON
 * answers, so a repeated request with the same key would get a 409.
 * @words download, attachment, csv, export
 */
export function sendFile(
  response: Response,
  { content, fileName, contentType }: { content: string | Buffer; fileName: string; contentType: string },
): void {
  // Line breaks, quotes and slashes in a name could change the header or the folder.
  response.attachment(fileName.replace(/[\p{Cc}"/\\]+/gu, '-'));
  response.type(contentType).send(content);
}

/**
 * Takes only the listed fields of a record, so that nothing else leaves the server. A field without a value is null.
 * @words pick, fields, hide, safe, output
 */
export function toPublic<T extends object, K extends keyof T>(
  record: T,
  fields: readonly K[],
): { [P in K]: Exclude<T[P], undefined> | null } {
  const entries = fields.map((field) => [field, record[field] ?? null]);
  return Object.fromEntries(entries) as { [P in K]: Exclude<T[P], undefined> | null };
}

import type { ErrorRequestHandler } from 'express';
import { HTTP_STATUS } from '@/constants/http-status';
import { sendFailure } from '@/helpers/answers';
import { AppError } from '@/helpers/errors';
import { logger } from '@/helpers/logger';
import { messages } from '@/messages';

/**
 * The one place that answers errors. An AppError is shown to the user. Everything else is a bug: the details go into
 * the log, and the user only sees that something went wrong.
 * @words catch, failure, bug, 500
 */
export const errorHandler: ErrorRequestHandler = (error: unknown, _request, response, _next) => {
  const expected = error instanceof AppError ? error : readRequestError(error);
  if (!expected) logger.error({ err: error }, messages.server.unexpectedError);
  if (response.headersSent) response.destroy();
  else sendFailure(response, expected ?? new AppError(HTTP_STATUS.unexpected, messages.common.unexpected));
};

/** Express itself refuses some requests before a feature sees them, with a status from 400 to 499. */
function readRequestError(error: unknown): AppError | null {
  const { status } = (error ?? {}) as { status?: unknown };
  if (typeof status !== 'number' || status < HTTP_STATUS.badRequest || status >= HTTP_STATUS.unexpected) return null;
  if (status === HTTP_STATUS.tooLarge) return new AppError(status, messages.common.tooLarge);
  return AppError.badRequest(error instanceof URIError ? messages.common.wrongId : messages.common.brokenJson);
}

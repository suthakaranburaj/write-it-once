import type { ErrorRequestHandler } from 'express';
import { HTTP_STATUS } from '@/constants/http-status';
import { sendFailure } from '@/helpers/answers';
import { AppError } from '@/helpers/errors';
import { logger } from '@/helpers/logger';
import { messages } from '@/messages';

/** How the body parser of Express names its errors, for example entity.parse.failed. */
const BODY_PROBLEM = /^(charset|encoding|entity|request)\./;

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

/**
 * Express itself refuses some requests before a feature sees them, with a status from 400 to 499. The errors of other
 * services often have a status too, but that is their answer to us and not our answer to the visitor.
 */
function readRequestError(error: unknown): AppError | null {
  const { status, type } = (error ?? {}) as { status?: unknown; type?: unknown };
  if (typeof status !== 'number' || status < HTTP_STATUS.badRequest || status >= HTTP_STATUS.unexpected) return null;
  const isFromExpress = error instanceof URIError || BODY_PROBLEM.test(String(type));
  if (!isFromExpress) return null;
  if (status === HTTP_STATUS.tooLarge) return new AppError(status, messages.common.tooLarge);
  return AppError.badRequest(error instanceof URIError ? messages.common.wrongId : messages.common.brokenJson);
}

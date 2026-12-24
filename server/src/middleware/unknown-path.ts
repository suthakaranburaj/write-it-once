import type { RequestHandler } from 'express';
import { AppError } from '@/helpers/errors';
import { messages } from '@/messages';

/**
 * Responds with 404 to every path that no feature handles.
 * @words route, missing, 404
 */
export const unknownPath: RequestHandler = () => {
  throw AppError.notFound(messages.common.unknownPath);
};

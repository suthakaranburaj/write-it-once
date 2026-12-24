import type { RequestHandler } from 'express';
import { AppError } from '@/helpers/errors';
import { messages } from '@/messages';

/**
 * Answers every address that no feature has with 404.
 * @words route, missing, 404
 */
export const unknownPath: RequestHandler = () => {
  throw AppError.notFound(messages.common.unknownPath);
};

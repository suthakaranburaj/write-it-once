import type { RequestHandler } from 'express';
import { rateLimit } from 'express-rate-limit';
import { HTTP_STATUS } from '@/constants/http-status';
import { AppError } from '@/helpers/errors';
import { messages } from '@/messages';

/**
 * Refuses an address that sends too many requests in one minute.
 * @words rate, limit, block, 429
 */
export function limitRequests(requestsPerMinute: number): RequestHandler {
  return rateLimit({
    limit: requestsPerMinute,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    handler: (_request, _response, next) => {
      next(new AppError(HTTP_STATUS.tooManyRequests, messages.common.tooManyRequests));
    },
  });
}

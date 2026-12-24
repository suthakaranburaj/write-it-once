import type { RequestHandler } from 'express';
import { newId } from '@/helpers/ids';
import { logger, runWithRequestId } from '@/helpers/logger';
import { messages } from '@/messages';

declare module 'http' {
  interface IncomingMessage {
    id: string;
  }
}

/**
 * Gives every request an id and writes one log line when it is done. The line never has the text after the ? in it.
 * @words log, trace, id, time
 */
export const requestLog: RequestHandler = (request, response, next) => {
  const start = performance.now();
  request.id = newId();
  response.once('close', () => {
    const line = {
      method: request.method,
      path: request.originalUrl.split('?')[0],
      status: response.statusCode,
      duration_ms: Math.round(performance.now() - start),
    };
    runWithRequestId(request.id, () => {
      logger.info(line, response.writableFinished ? messages.server.requestDone : messages.server.requestCancelled);
    });
  });
  runWithRequestId(request.id, next);
};

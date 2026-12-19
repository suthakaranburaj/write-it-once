import { createHash } from 'node:crypto';
import { delay } from 'es-toolkit';
import type { Request, RequestHandler, Response } from 'express';
import { HTTP_STATUS } from '@/constants/http-status';
import {
  MAX_REQUEST_KEY_LENGTH,
  REQUEST_KEY_CHECK_MS,
  REQUEST_KEY_HOURS,
  REQUEST_KEY_WAIT_MS,
} from '@/constants/limits';
import type { StoredAnswer } from '@/database/request-key-store';
import { requestKeys } from '@/database/request-keys';
import { sendAgain } from '@/helpers/answers';
import { AppError } from '@/helpers/errors';
import { logger } from '@/helpers/logger';
import { addDuration } from '@/helpers/time';
import { messages } from '@/messages';

const CHANGING_METHODS = ['POST', 'PATCH', 'PUT', 'DELETE'];

/**
 * Makes a request safe to send twice, for example after a lost connection: with the same header Idempotency-Key it runs
 * only once, and both get the same answer. Without the header it does nothing.
 * @words idempotency, double, twice, repeat, retry
 */
export const preventDuplicate: RequestHandler = async (request, response, next) => {
  const key = request.get('idempotency-key');
  if (!key || !CHANGING_METHODS.includes(request.method)) {
    next();
    return;
  }
  if (key.length > MAX_REQUEST_KEY_LENGTH) throw AppError.badRequest(messages.common.wrongRequestKey);

  const storedAnswer = await reserveKey(key, describeRequest(request));
  if (storedAnswer) {
    sendAgain(response, storedAnswer);
    return;
  }
  keepAnswer(key, response);
  next();
};

/** Takes the key for this request. When another request has it, this waits for the answer of that one. */
async function reserveKey(key: string, requestHash: string): Promise<StoredAnswer | null> {
  const expiresAt = addDuration(new Date(), { hours: REQUEST_KEY_HOURS });
  const end = performance.now() + REQUEST_KEY_WAIT_MS;
  for (;;) {
    const other = await requestKeys.reserve({ key, requestHash, expiresAt });
    if (other === 'reserved') return null;
    if (other.requestHash !== requestHash) throw AppError.conflict(messages.common.otherData);
    if (other.answer) return other.answer;
    // After a crash nobody knows whether the first request was saved, so it never runs a second time by itself.
    if (performance.now() >= end) throw AppError.conflict(messages.common.stillSaving);
    await delay(REQUEST_KEY_CHECK_MS);
  }
}

/** Saves the answer before it is sent. After an error the key is free again, so that a corrected request can use it. */
function keepAnswer(key: string, response: Response): void {
  const sendJson = response.json.bind(response);
  const keepAndSend = async (statusCode: number, body: unknown) => {
    const isDone = statusCode < HTTP_STATUS.badRequest;
    const kept = isDone ? requestKeys.saveAnswer(key, { statusCode, body }) : requestKeys.release(key);
    await kept.catch((error: unknown) => {
      logger.error({ err: error }, messages.server.answerNotKept);
    });
    // A bug after the answer may have changed the status in the meantime.
    response.status(statusCode);
    sendJson(body);
  };

  let isAnswered = false;
  response.json = (body: unknown) => {
    // What can't become JSON has to fail here, where the error handler still gets the error.
    JSON.stringify(body);
    if (isAnswered) logger.error(new Error(messages.server.answeredTwice));
    else {
      isAnswered = true;
      keepAndSend(response.statusCode, body).catch((error: unknown) => {
        logger.error({ err: error }, messages.server.unexpectedError);
        if (!response.writableEnded) response.destroy();
      });
    }
    return response;
  };
}

function describeRequest({ method, originalUrl, body }: Request): string {
  const text = JSON.stringify([method, originalUrl, (body as unknown) ?? null]);
  return createHash('sha256').update(text).digest('hex');
}

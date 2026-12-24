import { mongo } from 'mongoose';
import { AppError } from '@/helpers/errors';

const ALREADY_EXISTS = 11_000;

/**
 * Maps a duplicate key error from the database to a 409 with your message. Any other error is returned unchanged.
 * @words unique, duplicate, conflict, 409
 */
export function toAppError(error: unknown, messages: { alreadyExists: string }): unknown {
  return isDuplicate(error) ? AppError.conflict(messages.alreadyExists) : error;
}

/**
 * Checks whether an error means that the value already exists.
 * @words unique, conflict, mongodb
 */
export function isDuplicate(error: unknown): boolean {
  return error instanceof mongo.MongoServerError && error.code === ALREADY_EXISTS;
}

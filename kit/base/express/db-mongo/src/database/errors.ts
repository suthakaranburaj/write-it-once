import { mongo } from 'mongoose';
import { AppError } from '@/helpers/errors';

const ALREADY_EXISTS = 11_000;

/**
 * Turns "already exists" from the database into a 409 with your text. Every other error comes back as it is.
 * @words unique, duplicate, conflict, 409
 */
export function toAppError(error: unknown, messages: { alreadyExists: string }): unknown {
  return isDuplicate(error) ? AppError.conflict(messages.alreadyExists) : error;
}

/**
 * Says whether a value could not be saved because it exists already.
 * @words unique, conflict, mongodb
 */
export function isDuplicate(error: unknown): boolean {
  return error instanceof mongo.MongoServerError && error.code === ALREADY_EXISTS;
}

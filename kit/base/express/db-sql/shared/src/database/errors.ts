import { Prisma } from '@/database/generated/client';
import { AppError } from '@/helpers/errors';
import { messages } from '@/messages';

const ALREADY_EXISTS = 'P2002';
const BROKEN_LINK = 'P2003';
const NOT_FOUND = 'P2025';

/**
 * Maps unique and foreign key violations from the database to a 409, with your message for duplicates. Any other error
 * is returned unchanged.
 * @words unique, duplicate, conflict, foreign, 409
 */
export function toAppError(error: unknown, texts: { alreadyExists: string }): unknown {
  if (hasCode(error, BROKEN_LINK)) return AppError.conflict(messages.common.linkedRecord);
  return isDuplicate(error) ? AppError.conflict(texts.alreadyExists) : error;
}

/**
 * Checks whether an error means that the value already exists.
 * @words unique, conflict, prisma
 */
export function isDuplicate(error: unknown): boolean {
  return hasCode(error, ALREADY_EXISTS);
}

/**
 * Checks whether an error means that the row to change doesn't exist.
 * @words missing, 404, prisma
 */
export function isMissingRow(error: unknown): boolean {
  return hasCode(error, NOT_FOUND);
}

function hasCode(error: unknown, code: string): boolean {
  return error instanceof Prisma.PrismaClientKnownRequestError && error.code === code;
}

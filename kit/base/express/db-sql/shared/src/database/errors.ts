import { Prisma } from '@/database/generated/client';
import { AppError } from '@/helpers/errors';

const ALREADY_EXISTS = 'P2002';
const NOT_FOUND = 'P2025';

/**
 * Turns "already exists" from the database into a 409 with your text. Every other error comes back as it is.
 * @words unique, duplicate, conflict, 409
 */
export function toAppError(error: unknown, messages: { alreadyExists: string }): unknown {
  return isDuplicate(error) ? AppError.conflict(messages.alreadyExists) : error;
}

/**
 * Says whether a value could not be saved because it exists already.
 * @words unique, conflict, prisma
 */
export function isDuplicate(error: unknown): boolean {
  return hasCode(error, ALREADY_EXISTS);
}

/**
 * Says whether a change failed because its row does not exist.
 * @words missing, 404, prisma
 */
export function isMissingRow(error: unknown): boolean {
  return hasCode(error, NOT_FOUND);
}

function hasCode(error: unknown, code: string): boolean {
  return error instanceof Prisma.PrismaClientKnownRequestError && error.code === code;
}

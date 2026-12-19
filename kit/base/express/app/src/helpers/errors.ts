import { HTTP_STATUS } from '@/constants/http-status';
import { messages } from '@/messages';

export type FieldProblem = { field: string; message: string };

/**
 * An expected error. The user sees its text and its status. Every other error is a bug and is answered with 500.
 * @words throw, status, problem, refuse
 */
export class AppError extends Error {
  override readonly name = 'AppError';
  readonly statusCode: number;
  readonly errors: FieldProblem[];

  constructor(statusCode: number, message: string, errors: FieldProblem[] = []) {
    super(message);
    this.statusCode = statusCode;
    this.errors = errors;
  }

  static badRequest(this: void, message: string, errors?: FieldProblem[]): AppError {
    return new AppError(HTTP_STATUS.badRequest, message, errors);
  }

  static unauthorized(this: void, message: string, errors?: FieldProblem[]): AppError {
    return new AppError(HTTP_STATUS.unauthorized, message, errors);
  }

  static forbidden(this: void, message: string, errors?: FieldProblem[]): AppError {
    return new AppError(HTTP_STATUS.forbidden, message, errors);
  }

  static notFound(this: void, message: string, errors?: FieldProblem[]): AppError {
    return new AppError(HTTP_STATUS.notFound, message, errors);
  }

  static conflict(this: void, message: string, errors?: FieldProblem[]): AppError {
    return new AppError(HTTP_STATUS.conflict, message, errors);
  }
}

/**
 * The server can't start until somebody changes something, such as a setting. The message says what.
 * @words start, setting, port
 */
export class StartError extends Error {
  override readonly name = 'StartError';
}

/**
 * Gives the record back, or answers "not found" when there is none.
 * @words exists, missing, null, 404
 */
export function mustExist<T>(record: T | null | undefined, message: string): T {
  if (record === null || record === undefined) throw AppError.notFound(message);
  return record;
}

/**
 * Put it into the last branch of a switch: TypeScript then shows every case that was forgotten.
 * @words switch, exhaustive, default
 */
export function assertNever(value: never): never {
  throw new Error(messages.server.forgottenCase(String(value)));
}

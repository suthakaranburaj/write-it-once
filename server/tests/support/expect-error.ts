import type { Response } from 'supertest';
import { expect } from 'vitest';
import { isValidId } from '@/helpers/ids';

/**
 * Asserts that a response is an error in the standard format, with the given status and, optionally, a field or
 * message.
 * @words assert, status, failure, 422
 */
export function expectError(
  answer: Response,
  { statusCode, field, message }: { statusCode: number; field?: string; message?: string },
): void {
  const body = answer.body as { errors: { field: string }[]; request_id: string };
  expect(body).toEqual({
    success: false,
    status_code: statusCode,
    message: message ?? (expect.any(String) as string),
    data: null,
    errors: expect.any(Array) as unknown[],
    request_id: expect.any(String) as string,
  });
  expect(answer.status).toBe(statusCode);
  expect(isValidId(body.request_id)).toBe(true);
  for (const problem of body.errors) {
    expect(problem).toEqual({ field: expect.any(String) as string, message: expect.any(String) as string });
  }
  if (field !== undefined) expect(body.errors.map((problem) => problem.field)).toContain(field);
}

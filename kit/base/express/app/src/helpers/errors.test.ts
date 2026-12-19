import { expect, it } from 'vitest';
import { AppError, assertNever, mustExist } from '@/helpers/errors';

it('mustExist gives the record, also when it is 0, false or an empty text', () => {
  for (const record of [{ id: '1' }, 0, false, '']) expect(mustExist(record, 'gone')).toBe(record);
});

it.each([null, undefined])('mustExist answers "not found" for %s', (record) => {
  expect(() => mustExist(record, 'gone')).toThrow(expect.objectContaining({ statusCode: 404, message: 'gone' }));
});

it.each([
  ['badRequest', 400],
  ['unauthorized', 401],
  ['forbidden', 403],
  ['notFound', 404],
  ['conflict', 409],
] as const)('AppError.%s has the status %i', (name, statusCode) => {
  const error = AppError[name]('text', [{ field: 'title', message: 'wrong' }]);
  expect(error).toBeInstanceOf(AppError);
  expect(error).toMatchObject({ statusCode, message: 'text', errors: [{ field: 'title', message: 'wrong' }] });
  expect(AppError[name]('text').errors).toEqual([]);
});

it('assertNever names the case that was forgotten', () => {
  expect(() => assertNever('paid' as never)).toThrow(/paid/);
});

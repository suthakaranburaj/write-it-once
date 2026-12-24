import { expect, it } from 'vitest';
import { isValidId, newId } from '@/helpers/ids';

it('creates valid ids that sort in the order they were created', () => {
  const ids = Array.from({ length: 1000 }, newId);
  expect(ids.every(isValidId)).toBe(true);
  expect(new Set(ids).size).toBe(1000);
  expect([...ids].sort()).toEqual(ids);
});

it.each([
  ['a v4 id', '9b2f1c1e-6f0a-4d2b-9a53-0c7c1f6b2e11'],
  ['an empty text', ''],
  ['another text', 'abc'],
])('refuses %s', (_, text) => {
  expect(isValidId(text)).toBe(false);
});

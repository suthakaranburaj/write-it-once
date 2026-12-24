import { expect, it } from 'vitest';
import { buildCursorPage, readCursor } from '@/database/cursor';
import { newId } from '@/helpers/ids';
import type { Sort } from '@/helpers/input';
import { messages } from '@/messages';

const newest: Sort = { field: 'createdAt', direction: 'desc' };
const rows = [1, 2, 3].map((day) => ({ id: newId(), title: 'தமிழ் 👨‍👩‍👧‍👦', createdAt: new Date(day), body: null }));

it('gives the cursor of the last row that is shown, and null on the last page', () => {
  const page = buildCursorPage(rows, { limit: 2, sort: newest });
  expect(page.items).toEqual(rows.slice(0, 2));
  expect(readCursor(page.nextCursor ?? '', newest)).toEqual({ value: new Date(2).toISOString(), id: rows[1]?.id });
  expect(buildCursorPage(rows, { limit: 3, sort: newest }).nextCursor).toBeNull();
  expect(buildCursorPage([], { limit: 3, sort: newest })).toEqual({ items: [], nextCursor: null });
});

it('keeps text in every language, and fits into an address', () => {
  const sort: Sort = { field: 'title', direction: 'asc' };
  const { nextCursor } = buildCursorPage(rows, { limit: 1, sort });
  expect(nextCursor).toMatch(/^[\w-]+$/);
  expect(readCursor(nextCursor ?? '', sort).value).toBe('தமிழ் 👨‍👩‍👧‍👦');
});

it('refuses a cursor that is broken or belongs to another order', () => {
  const { nextCursor } = buildCursorPage(rows, { limit: 1, sort: newest });
  const encode = (value: unknown) => Buffer.from(JSON.stringify(value)).toString('base64url');
  const broken = [
    '',
    'abc',
    encode({}),
    encode(['-created_at', { $ne: null }, newId()]),
    encode(['-created_at', 1, 'x']),
  ];
  const refused = expect.objectContaining({
    statusCode: 422,
    errors: [{ field: 'cursor', message: messages.database.wrongCursor }],
  }) as Error;
  for (const text of broken) expect(() => readCursor(text, newest), text).toThrow(refused);
  expect(() => readCursor(nextCursor ?? '', { field: 'title', direction: 'asc' })).toThrow(refused);
});

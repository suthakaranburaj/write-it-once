import { expect, it } from 'vitest';
import { z } from 'zod';
import {
  buildFilters,
  dateSchema,
  emailSchema,
  listOptionsSchema,
  parseJsonSafely,
  parseSort,
  pickAllowed,
} from '@/helpers/input';

const fallback = { field: 'createdAt', direction: 'desc' } as const;

it('parseSort reads a name and its direction', () => {
  expect(parseSort('-created_at', ['createdAt', 'title'], fallback)).toEqual(fallback);
  expect(parseSort('title', ['createdAt', 'title'], fallback)).toEqual({ field: 'title', direction: 'asc' });
  expect(parseSort(undefined, ['title'], fallback)).toBe(fallback);
});

it.each(['secret', '', '-', '--title'])('parseSort rejects "%s"', (text) => {
  expect(() => parseSort(text, ['title'], fallback)).toThrow(
    expect.objectContaining({ statusCode: 422, errors: [expect.objectContaining({ field: 'sort' })] }),
  );
});

it('buildFilters uses only listed columns that have a value', () => {
  expect(buildFilters({ isPinned: true, other: 1, title: undefined, kind: '' }, ['isPinned', 'title', 'kind'])).toEqual(
    {
      isPinned: true,
    },
  );
  expect(buildFilters({ isPinned: false, body: null }, ['isPinned', 'body'])).toEqual({ isPinned: false, body: null });
});

it('pickAllowed keeps null and leaves out what was not sent', () => {
  const sent: { title?: string; body: null; isAdmin: boolean } = { title: undefined, body: null, isAdmin: true };
  expect(pickAllowed(sent, ['title', 'body'])).toEqual({ body: null });
  expect(pickAllowed(sent, ['title', 'body'])).not.toHaveProperty('title');
});

it('parseJsonSafely returns null for broken JSON and for the wrong shape', () => {
  const schema = z.object({ a: z.number() });
  expect(parseJsonSafely('{"a":1}', schema)).toEqual({ a: 1 });
  expect(parseJsonSafely('{"a":', schema)).toBeNull();
  expect(parseJsonSafely('{"a":"1"}', schema)).toBeNull();
});

it.each(['0', '101', 'x', '1.5', ''])('rejects the limit "%s"', (limit) => {
  expect(listOptionsSchema.safeParse({ limit }).success).toBe(false);
});

it('fills in default list options', () => {
  expect(listOptionsSchema.parse({})).toEqual({ limit: 20 });
  expect(listOptionsSchema.parse({ limit: '100', search: ' milk ' })).toEqual({ limit: 100, search: 'milk' });
  expect(listOptionsSchema.safeParse({ search: 'x'.repeat(101) }).success).toBe(false);
});

it('emailSchema trims an address and converts it to lowercase', () => {
  expect(emailSchema.parse('  Asha@Example.COM ')).toBe('asha@example.com');
  expect(emailSchema.safeParse('asha@').success).toBe(false);
});

it('dateSchema accepts a day and a timestamp, and rejects a day that does not exist', () => {
  expect(dateSchema.parse('2026-01-31')).toEqual(new Date('2026-01-31T00:00:00Z'));
  expect(dateSchema.parse('2026-01-31T10:00:00+05:30')).toEqual(new Date('2026-01-31T04:30:00Z'));
  for (const text of ['2026-02-30', '31.01.2026', 'tomorrow', '2026-01-31T10:00:00']) {
    expect(dateSchema.safeParse(text).success, text).toBe(false);
  }
});

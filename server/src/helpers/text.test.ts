import { expect, it } from 'vitest';
import { generateCode, makeUniqueSlug, normalizeEmail, slugify, truncate } from '@/helpers/text';
import cases from '@tests/cases/text.json';
import { runSharedCases } from '@tests/support/run-shared-cases';

runSharedCases(cases, { slugify, normalizeEmail, truncate });

it('generateCode has no letters that look like another one', () => {
  for (let count = 0; count < 200; count += 1) expect(generateCode('ORD')).toMatch(/^ORD-[2-9A-HJKMNP-Z]{4}$/);
  expect(generateCode('X', 10)).toMatch(/^X-.{10}$/);
});

it('makeUniqueSlug counts up until a name is free', async () => {
  expect(await makeUniqueSlug('Notes', (slug) => Promise.resolve(['notes', 'notes-2'].includes(slug)))).toBe('notes-3');
  expect(await makeUniqueSlug('Notes', () => Promise.resolve(false))).toBe('notes');
});

it('makeUniqueSlug takes a random ending after 20 tries', async () => {
  const asked: string[] = [];
  const slug = await makeUniqueSlug('Notes', (text) => {
    asked.push(text);
    return Promise.resolve(true);
  });
  expect(asked).toHaveLength(20);
  expect(slug).toMatch(/^notes-[0-9a-f]{8}$/);
});

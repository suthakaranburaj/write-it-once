import { describe, expect, it } from 'vitest';
import { formatList, getInitials, pluralize, truncate } from '@/helpers/format-text';
import cases from '@tests/cases/text.json';

it('joins a list', () => {
  expect(formatList(['A', 'B', 'C'])).toBe('A, B and C');
  expect(formatList(['A'])).toBe('A');
  expect(formatList([])).toBe('');
});

it.each([
  ['Asha Rao', 'AR'],
  ['Asha Devi Rao', 'AR'],
  ['  asha ', 'A'],
  ['அனு ராவ்', 'அரா'],
  ['', '?'],
])('the initials of "%s" are %s', (name, initials) => {
  expect(getInitials(name)).toBe(initials);
});

it('counts things', () => {
  expect([0, 1, 2].map((count) => pluralize(count, 'note'))).toEqual(['0 notes', '1 note', '2 notes']);
  expect(pluralize(2, 'child', 'children')).toBe('2 children');
  expect(pluralize(150_000, 'note')).toBe('1,50,000 notes');
});

describe('truncate, the same as in the server', () => {
  it.each(cases.filter(({ helper }) => helper === 'truncate'))('$name', ({ input, output }) => {
    const [text, maxLength] = input as [string, number];
    expect(truncate(text, maxLength)).toBe(output);
  });
});

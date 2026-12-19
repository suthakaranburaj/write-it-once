import { expect, it } from 'vitest';
import { toCamelKeys, toCamelName, toSnakeKeys, toSnakeName } from '@/helpers/case-names';
import cases from '@tests/cases/case-names.json';

it.each(cases)('changes $snake to $camel and back', ({ snake, camel }) => {
  expect(toCamelName(snake)).toBe(camel);
  expect(toSnakeName(camel)).toBe(snake);
});

it('changes the names in lists and in objects inside objects', () => {
  expect(toCamelKeys({ due_date: 1, list: [{ is_done: true }, 'a_b'] })).toEqual({
    dueDate: 1,
    list: [{ isDone: true }, 'a_b'],
  });
});

it('leaves the inside of a field that ends in _json as it is', () => {
  const inside = { darkMode: true, 'My Key': 1, with_line: [{ a_b: 1 }] };
  expect(toSnakeKeys({ settingsJson: inside, items: [{ createdAt: null }] })).toEqual({
    settings_json: inside,
    items: [{ created_at: null }],
  });
  expect(toCamelKeys({ settings_json: inside })).toEqual({ settingsJson: inside });
});

it('keeps dates as dates', () => {
  const day = new Date(0);
  expect(toSnakeKeys({ createdAt: day })).toEqual({ created_at: day });
});

it.each([null, undefined, 'a_b', 5])('gives %s back as it is', (value) => {
  expect(toSnakeKeys(value)).toBe(value);
  expect(toCamelKeys(value)).toBe(value);
});

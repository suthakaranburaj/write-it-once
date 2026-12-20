import { describe, expect, it } from 'vitest';
import { toCamelKeys, toCamelName, toSnakeKeys, toSnakeName } from '@/helpers/case-names';
import cases from '@tests/cases/case-names.json';

describe.each(cases)('$snake and $camel', ({ snake, camel }) => {
  it('are the same name', () => {
    expect(toSnakeName(camel)).toBe(snake);
    expect(toCamelName(snake)).toBe(camel);
  });
});

it('changes names at every depth, and leaves dates and the inside of free-form fields alone', () => {
  const date = new Date(0);
  const camel = {
    dueAt: date,
    myItems: [{ isDone: true }],
    settingsJson: { font_size: 1, darkMode: true },
    text: null,
  };
  const snake = {
    due_at: date,
    my_items: [{ is_done: true }],
    settings_json: { font_size: 1, darkMode: true },
    text: null,
  };
  expect(toSnakeKeys(camel)).toEqual(snake);
  expect(toCamelKeys(snake)).toEqual(camel);
});

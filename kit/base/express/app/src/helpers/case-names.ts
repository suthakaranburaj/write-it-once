import { isPlainObject } from 'es-toolkit';

/**
 * Checks whether a field holds free-form JSON whose inner names must be left alone, such as settingsJson or
 * settings_json.
 * @words json, settings, rename
 */
export function isFreeForm(name: string): boolean {
  return toSnakeName(name).endsWith('_json');
}

/**
 * Converts a name to snake_case: createdAt becomes created_at.
 * @words camel, rename, field
 */
export function toSnakeName(name: string): string {
  return name.replace(/(?<=.)[A-Z]/g, (letter) => `_${letter.toLowerCase()}`);
}

/**
 * Converts a name to camelCase: created_at becomes createdAt. An underscore before a digit stays, so line_2 is the same
 * in both.
 * @words snake, rename, field
 */
export function toCamelName(name: string): string {
  return name.replace(/(?<=.)_([a-z])/g, (_, letter: string) => letter.toUpperCase());
}

/**
 * Converts all keys of a value to snake_case, for JSON. The content of fields that end in _json is left alone.
 * @words camel, rename, answer, convert
 */
export function toSnakeKeys(value: unknown): unknown {
  return renameKeys(value, toSnakeName);
}

/**
 * Converts all keys of a value to camelCase, for TypeScript. The content of fields that end in _json is left alone.
 * @words snake, rename, request, convert
 */
export function toCamelKeys(value: unknown): unknown {
  return renameKeys(value, toCamelName);
}

function renameKeys(value: unknown, rename: (name: string) => string): unknown {
  if (Array.isArray(value)) return value.map((item) => renameKeys(item, rename));
  if (!isPlainObject(value)) return value;
  return Object.fromEntries(
    Object.entries(value).map(([name, inside]) => [
      rename(name),
      isFreeForm(name) ? inside : renameKeys(inside, rename),
    ]),
  );
}

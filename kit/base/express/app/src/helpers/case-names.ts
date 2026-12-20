import { isPlainObject } from 'es-toolkit';

/**
 * Says whether the inside of a field belongs to the user and keeps its names: settingsJson and settings_json do.
 * @words json, settings, rename
 */
export function isFreeForm(name: string): boolean {
  return toSnakeName(name).endsWith('_json');
}

/**
 * Changes one name to snake_case: createdAt becomes created_at.
 * @words camel, rename, field
 */
export function toSnakeName(name: string): string {
  return name.replace(/(?<=.)[A-Z]/g, (letter) => `_${letter.toLowerCase()}`);
}

/**
 * Changes one name to camelCase: created_at becomes createdAt. A digit after _ stays, so line_2 is the same in both.
 * @words snake, rename, field
 */
export function toCamelName(name: string): string {
  return name.replace(/(?<=.)_([a-z])/g, (_, letter: string) => letter.toUpperCase());
}

/**
 * Changes every name inside a value to snake_case, for JSON. The inside of a field that ends in _json stays as it is.
 * @words camel, rename, answer, convert
 */
export function toSnakeKeys(value: unknown): unknown {
  return renameKeys(value, toSnakeName);
}

/**
 * Changes every name inside a value to camelCase, for TypeScript. The inside of a field that ends in _json stays as it is.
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

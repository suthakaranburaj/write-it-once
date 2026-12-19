import { v7, validate, version } from 'uuid';

/**
 * Makes an id for a new record. Later ids sort after earlier ones.
 * @words uuid, unique, key
 */
export function newId(): string {
  return v7();
}

/**
 * Says whether a text is an id that newId could have made (UUID v7).
 * @words uuid, check, validate
 */
export function isValidId(text: string): boolean {
  return validate(text) && version(text) === 7;
}

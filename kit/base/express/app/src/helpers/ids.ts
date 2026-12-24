import { v7, validate, version } from 'uuid';

/**
 * Creates an id for a new record. Ids sort by creation time.
 * @words uuid, unique, key
 */
export function newId(): string {
  return v7();
}

/**
 * Checks whether a string is an id that newId could have created (UUID v7).
 * @words uuid, check, validate
 */
export function isValidId(text: string): boolean {
  return validate(text) && version(text) === 7;
}

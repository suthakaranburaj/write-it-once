import { z, type ZodType } from 'zod';
import { HTTP_STATUS } from '@/constants/http-status';
import { DEFAULT_LIST_LIMIT, MAX_LIST_LIMIT, MAX_SEARCH_LENGTH } from '@/constants/limits';
import { toCamelName, toSnakeName } from '@/helpers/case-names';
import { AppError } from '@/helpers/errors';
import { messages } from '@/messages';

export type Sort = { field: string; direction: 'asc' | 'desc' };
export type FilterValue =
  | string
  | number
  | boolean
  | null
  | { in: (string | number)[] }
  | { from?: Date | number; to?: Date | number };
export type Filters = Record<string, FilterValue>;

/**
 * Checks an email address and gives it trimmed and in lower case.
 * @words mail, validate, schema
 */
export const emailSchema = z.string().trim().toLowerCase().pipe(z.email());

/**
 * Checks an id that newId made.
 * @words uuid, validate, schema
 */
export const idSchema = z.uuidv7().toLowerCase();

/**
 * Checks a day (2026-01-31) or a moment with its time zone (2026-01-31T10:00:00Z) and gives a Date.
 * @words time, day, validate, schema
 */
export const dateSchema = z
  .union([z.iso.date(), z.iso.datetime({ offset: true })], {
    error: ({ input }) => (input === undefined ? undefined : messages.validation.wrongDate),
  })
  .transform((text) => new Date(text));

/**
 * Checks the options that every list has: limit, cursor, sort and search. Add the filters of your list with .extend().
 * @words page, query, pagination, schema
 */
export const listOptionsSchema = z.object({
  limit: z.coerce.number().int().min(1).max(MAX_LIST_LIMIT).default(DEFAULT_LIST_LIMIT),
  cursor: z.string().optional(),
  sort: z.string().optional(),
  search: z.string().trim().max(MAX_SEARCH_LENGTH).optional(),
});

/**
 * Reads a sort order such as -created_at (newest first). Only the allowed fields pass.
 * @words order, list, direction
 */
export function parseSort(text: string | undefined, allowed: readonly string[], fallback: Sort): Sort {
  if (text === undefined) return fallback;
  const field = toCamelName(text.replace(/^-/, ''));
  if (!allowed.includes(field)) {
    const message = messages.validation.wrongSort(allowed.map(toSnakeName).join(', '));
    throw new AppError(HTTP_STATUS.wrongInput, messages.common.wrongInput, [{ field: 'sort', message }]);
  }
  return { field, direction: text.startsWith('-') ? 'desc' : 'asc' };
}

/**
 * Takes the filters of a list from the checked query. Only the allowed fields pass, and empty ones are left out.
 * @words where, query, list, search
 */
export function buildFilters(query: Record<string, unknown>, allowed: readonly string[]): Filters {
  const filled = allowed.filter((field) => query[field] !== undefined && query[field] !== '');
  return Object.fromEntries(filled.map((field) => [field, query[field] as FilterValue]));
}

/**
 * Takes the allowed fields that were sent. null stays, because it empties a field.
 * @words pick, fields, change, patch
 */
export function pickAllowed<T extends object, K extends keyof T>(
  source: T,
  allowed: readonly K[],
): Partial<Pick<T, K>> {
  const sent = allowed.filter((field) => source[field] !== undefined);
  return Object.fromEntries(sent.map((field) => [field, source[field]])) as Partial<Pick<T, K>>;
}

/**
 * Reads JSON from a place you don't control. Gives null when it is broken or has another shape than the schema.
 * @words json, parse, read, validate
 */
export function parseJsonSafely<T>(text: string, schema: ZodType<T>): T | null {
  try {
    return schema.safeParse(JSON.parse(text)).data ?? null;
  } catch {
    return null;
  }
}

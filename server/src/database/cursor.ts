import { z } from 'zod';
import { HTTP_STATUS } from '@/constants/http-status';
import type { ListPage } from '@/database/types';
import { AppError } from '@/helpers/errors';
import { idSchema, parseJsonSafely, type Sort } from '@/helpers/input';
import { messages } from '@/messages';

const cursorSchema = z.tuple([z.string(), z.union([z.string(), z.number(), z.boolean()]), idSchema]);

/**
 * Cuts one page out of the rows and adds the cursor for the next page. Query one row more than the limit first.
 * @words list, pagination, next, page
 */
export function buildCursorPage<T extends { id: string }>(
  rows: T[],
  { limit, sort }: { limit: number; sort: Sort },
): ListPage<T> {
  const items = rows.slice(0, limit);
  const last = items.at(-1);
  if (rows.length <= limit || !last) return { items, nextCursor: null };
  const value = (last as Record<string, unknown>)[sort.field];
  const cursor = JSON.stringify([describeSort(sort), value, last.id]);
  return { items, nextCursor: Buffer.from(cursor).toString('base64url') };
}

/**
 * Reads the position where the previous page ended. A malformed cursor, or one from a different sort order, is rejected
 * with 422.
 * @words list, pagination, next, page
 */
export function readCursor(text: string, sort: Sort): { value: string | number | boolean; id: string } {
  const cursor = parseJsonSafely(Buffer.from(text, 'base64url').toString(), cursorSchema);
  if (cursor?.[0] !== describeSort(sort)) {
    const message = messages.database.wrongCursor;
    throw new AppError(HTTP_STATUS.wrongInput, messages.common.wrongInput, [{ field: 'cursor', message }]);
  }
  return { value: cursor[1], id: cursor[2] };
}

function describeSort({ field, direction }: Sort): string {
  return `${direction}:${field}`;
}

import { z } from 'zod';
import { HTTP_STATUS } from '@/constants/http-status';
import { AppError } from '@/helpers/errors';
import type { Filters } from '@/helpers/input';
import { messages } from '@/messages';

const border = z.union([z.date(), z.number()]).optional();
const valueSchema = z.union([
  z.union([z.string(), z.number(), z.boolean(), z.null()]).transform((equals) => ({ equals })),
  z.strictObject({ in: z.array(z.union([z.string(), z.number()])) }).transform((value) => ({ oneOf: value.in })),
  z.strictObject({ from: border, to: border }).refine(({ from, to }) => from !== undefined || to !== undefined),
]);

export type Condition = { field: string } & z.output<typeof valueSchema>;

/**
 * Splits filters into conditions the database layer understands. Anything other than a plain value, a list or a range
 * is rejected, so a request can't smuggle in a database operator.
 * @words where, query, condition, operator, safe
 */
export function readFilters(filters: Filters = {}): Condition[] {
  return Object.entries(filters).map(([field, value]) => {
    const result = valueSchema.safeParse(value);
    if (result.success) return { field, ...result.data };
    const message = messages.validation.wrongValue;
    throw new AppError(HTTP_STATUS.wrongInput, messages.common.wrongInput, [{ field, message }]);
  });
}

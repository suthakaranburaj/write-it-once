import type { Request, RequestHandler, Response } from 'express';
import type { z, ZodType } from 'zod';
import { HTTP_STATUS } from '@/constants/http-status';
import { toCamelKeys } from '@/helpers/case-names';
import { AppError, type FieldProblem } from '@/helpers/errors';
import { messages } from '@/messages';

export type RequestSchemas = { body?: ZodType; params?: ZodType; query?: ZodType };
export type Input<S extends RequestSchemas> = {
  [K in keyof S]: S[K] extends ZodType ? z.output<S[K]> : never;
};

type Part = keyof RequestSchemas;

/**
 * Validates a request and passes the controller only the fields named in the schemas, in camelCase. An invalid path
 * parameter gives 400. An invalid body or query gives 422 and lists every invalid field.
 * @words check, body, query, params, 422
 */
export function validateRequest<S extends RequestSchemas>(
  schemas: S,
  controller: (input: Input<S>, response: Response, request: Request) => Promise<void> | void,
): RequestHandler {
  return async (request, response) => {
    const params = check('params', schemas, request.params);
    if (params.errors.length > 0) throw AppError.badRequest(messages.common.wrongId, params.errors);

    const body = check('body', schemas, request.body ?? {});
    const query = check('query', schemas, request.query);
    const errors = [...body.errors, ...query.errors];
    if (errors.length > 0) throw new AppError(HTTP_STATUS.wrongInput, messages.common.wrongInput, errors);

    await controller({ ...params.input, ...body.input, ...query.input } as Input<S>, response, request);
  };
}

function check(part: Part, schemas: RequestSchemas, sent: unknown): { input: object; errors: FieldProblem[] } {
  const schema = schemas[part];
  if (!schema) return { input: {}, errors: [] };
  const value = toCamelKeys(sent);
  const brokenPath = findNullCharacter(value);
  if (brokenPath) {
    return { input: {}, errors: [{ field: brokenPath.join('.'), message: messages.validation.wrongCharacter }] };
  }
  const result = schema.safeParse(value);
  if (result.success) return { input: { [part]: result.data }, errors: [] };
  const errors = result.error.issues.map(({ path, message }) => ({ field: path.join('.') || part, message }));
  return { input: {}, errors };
}

/** PostgreSQL can't store the null character (U+0000). Returns the path of the first field that contains it. */
function findNullCharacter(value: unknown): string[] | null {
  if (typeof value === 'string') return value.includes('\0') ? [] : null;
  if (typeof value !== 'object' || value === null) return null;
  for (const [name, inside] of Object.entries(value)) {
    const path = findNullCharacter(inside);
    if (path) return [name, ...path];
  }
  return null;
}

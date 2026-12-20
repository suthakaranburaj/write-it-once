type Answer = { status?: number; message?: string; nextCursor?: string | null; errors?: object[] };

/**
 * Makes an answer as the server sends it, for a test that replaces fetch. Write the names in `data` in snake_case.
 * @words fake, response, mock, fetch
 */
export function createAnswer(data: unknown, { status = 200, message = 'Done.', nextCursor, errors = [] }: Answer = {}) {
  const meta = nextCursor === undefined ? {} : { meta: { limit: 20, next_cursor: nextCursor } };
  const body = { success: status < 400, status_code: status, message, data, ...meta, errors, request_id: 'request-1' };
  return Response.json(body, { status });
}

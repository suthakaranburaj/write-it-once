import { API_PREFIX } from '@/constants/addresses';
import { REQUEST_WAIT_MS } from '@/constants/limits';
import { ApiError, type FieldProblem } from '@/helpers/api-error';
import { toCamelKeys, toCamelName, toSnakeKeys, toSnakeName } from '@/helpers/case-names';
import { messages } from '@/messages/messages';
import { settings } from '@/settings';

export type QueryValue = string | number | boolean | Date | null | undefined | (string | number)[];
export type ApiOptions = {
  query?: Record<string, QueryValue>;
  signal?: AbortSignal;
  /** The server runs two requests with the same key only once. useApiMutation sends it by itself. */
  requestKey?: string;
};
export type ApiAnswer<T> = {
  data: T;
  message: string;
  /** Only a list has it. */
  meta: { limit: number; nextCursor: string | null } | null;
};

type Call = ApiOptions & { method: string; body?: unknown };
type AnswerBody = {
  success?: unknown;
  message?: unknown;
  data?: unknown;
  meta?: ApiAnswer<unknown>['meta'];
  errors?: FieldProblem[];
  requestId?: string;
};

/**
 * Sends every request of the frontend. It changes the names between camelCase and snake_case, gives up after 20 seconds
 * and throws an ApiError when something goes wrong. Say with <T> what `data` holds, with a type from src/types/api.ts.
 * @words fetch, http, request, load, save
 */
export const api = {
  get: <T>(path: string, options?: ApiOptions) => send<T>(path, { method: 'GET', ...options }),
  post: <T>(path: string, body?: unknown, options?: ApiOptions) => send<T>(path, { method: 'POST', body, ...options }),
  patch: <T>(path: string, body?: unknown, options?: ApiOptions) =>
    send<T>(path, { method: 'PATCH', body, ...options }),
  delete: <T = null>(path: string, options?: ApiOptions) => send<T>(path, { method: 'DELETE', ...options }),
};

/**
 * Builds the address of a request. Empty values are left out, and the names in the query become snake_case.
 * @words url, query, path, link
 */
export function buildUrl(path: string, query: Record<string, QueryValue> = {}): string {
  const entries = Object.entries(query).flatMap(([name, value]) =>
    [value].flat().flatMap((item) => {
      const isEmpty = item === null || item === undefined || item === '';
      return isEmpty ? [] : [[toSnakeName(name), writeQueryValue(name, item)]];
    }),
  );
  const text = new URLSearchParams(entries).toString();
  return `${API_PREFIX}${path}${text && `?${text}`}`;
}

function writeQueryValue(name: string, value: string | number | boolean | Date): string {
  if (value instanceof Date) return value.toISOString();
  // The value of sort is the name of a field.
  return name === 'sort' ? toSnakeName(String(value)) : String(value);
}

async function send<T>(path: string, call: Call): Promise<ApiAnswer<T>> {
  const { method, body, query, signal, requestKey } = call;
  const address = buildUrl(path, query);
  const limit = startLimit(signal);
  try {
    const response = await fetch(isInBrowser() ? address : new URL(address, settings.backendUrl).href, {
      method,
      headers: {
        accept: 'application/json',
        ...(body !== undefined && { 'content-type': 'application/json' }),
        ...(requestKey !== undefined && { 'idempotency-key': requestKey }),
      },
      body: body === undefined ? null : JSON.stringify(toSnakeKeys(body)),
      signal: limit.signal,
    });
    return await readAnswer<T>(response);
  } catch (error) {
    // The page doesn't need this request any more, so there is nothing to tell the user.
    if (error instanceof ApiError || signal?.aborted) throw error;
    throw new ApiError(messages.common.serverNotAnswering, { cause: error });
  } finally {
    limit.end();
  }
}

/** Ends a request when the page leaves or the time is up. AbortSignal.any is missing on an iPhone with iOS 16. */
function startLimit(page: AbortSignal | undefined) {
  const controller = new AbortController();
  const leave = () => {
    controller.abort(page?.reason);
  };
  if (page?.aborted) leave();
  page?.addEventListener('abort', leave);
  const timer = setTimeout(() => {
    controller.abort(new DOMException('', 'TimeoutError'));
  }, REQUEST_WAIT_MS);
  const end = () => {
    clearTimeout(timer);
    page?.removeEventListener('abort', leave);
  };
  return { signal: controller.signal, end };
}

const isInBrowser = () => typeof window !== 'undefined';

async function readAnswer<T>(response: Response): Promise<ApiAnswer<T>> {
  const { status: statusCode, headers } = response;
  // When the server is off, Next.js answers with plain text, and a host in between often with a page.
  if (!headers.get('content-type')?.includes('json')) {
    throw new ApiError(messages.common.serverNotAnswering, { statusCode });
  }
  const json: unknown = await response.json().catch((cause: unknown) => {
    // The time limit or the page can also end a request while its answer arrives.
    if (!(cause instanceof SyntaxError)) throw cause;
    throw new ApiError(messages.common.serverNotAnswering, { statusCode, cause });
  });
  const body = toCamelKeys(json) as AnswerBody | null;
  if (typeof body?.message !== 'string') throw new ApiError(messages.common.unexpected, { statusCode });
  if (!response.ok || body.success !== true) {
    const errors = body.errors?.map(({ field, message }) => ({ field: toCamelName(field), message }));
    throw new ApiError(body.message, { statusCode, errors, requestId: body.requestId });
  }
  return { data: body.data as T, message: body.message, meta: body.meta ?? null };
}

import type { ZodType } from 'zod';
import { HTTP_STATUS } from '@/constants/http-status';
import { FETCH_WAIT_MS } from '@/constants/limits';
import { messages } from '@/messages';

export type OutsideServiceReason = keyof typeof messages.helpers.outsideService;

type FetchOptions<T> = {
  schema: ZodType<T>;
  timeoutMs?: number;
  method?: string;
  headers?: Record<string, string>;
  body?: unknown;
  shouldFollowRedirects?: boolean;
};

const FIRST_REDIRECT_STATUS = 300;

/**
 * Another service did not answer as expected. The reason says what happened.
 * @words api, external, failure, status
 */
export class OutsideServiceError extends Error {
  override readonly name = 'OutsideServiceError';
  readonly reason: OutsideServiceReason;

  /** Only the start of the address is shown, because the part after ? often has a key in it. */
  constructor(
    reason: OutsideServiceReason,
    address: URL,
    { detail = '', cause }: { detail?: string; cause?: unknown },
  ) {
    super(messages.helpers.outsideService[reason](address.origin + address.pathname, detail), { cause });
    this.reason = reason;
  }
}

/**
 * Asks another service for JSON, with a time limit, and checks the answer against a schema.
 * Never give it an address that a visitor typed: the host belongs into the code or the settings.
 * @words api, request, external, http, get
 */
export async function fetchJson<T>(url: string | URL, options: FetchOptions<T>): Promise<T> {
  const address = new URL(url);
  const response = await send(address, options);
  if (!response.ok) {
    const isRedirect = response.status >= FIRST_REDIRECT_STATUS && response.status < HTTP_STATUS.badRequest;
    throw new OutsideServiceError(isRedirect ? 'redirect' : 'status', address, { detail: String(response.status) });
  }
  const body = await response.json().catch((cause: unknown) => {
    throw new OutsideServiceError(isTimeout(cause) ? 'timeout' : 'not_json', address, { cause });
  });
  const result = options.schema.safeParse(body);
  if (result.success) return result.data;
  const fields = result.error.issues.map((issue) => issue.path.join('.') || 'body');
  throw new OutsideServiceError('wrong_shape', address, { detail: fields.join(', ') });
}

async function send<T>(address: URL, options: FetchOptions<T>): Promise<Response> {
  const { timeoutMs = FETCH_WAIT_MS, method = 'GET', headers, body, shouldFollowRedirects = false } = options;
  try {
    return await fetch(address, {
      method,
      headers: {
        accept: 'application/json',
        ...(body !== undefined && { 'content-type': 'application/json' }),
        ...headers,
      },
      body: body === undefined ? null : JSON.stringify(body),
      redirect: shouldFollowRedirects ? 'follow' : 'manual',
      signal: AbortSignal.timeout(timeoutMs),
    });
  } catch (cause) {
    throw new OutsideServiceError(isTimeout(cause) ? 'timeout' : 'network', address, { cause });
  }
}

function isTimeout(error: unknown): boolean {
  return error instanceof Error && error.name === 'TimeoutError';
}

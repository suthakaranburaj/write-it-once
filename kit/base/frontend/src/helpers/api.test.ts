import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { api, buildUrl } from '@/helpers/api';
import { ApiError } from '@/helpers/api-error';
import { messages } from '@/messages/messages';

const fetchMock = vi.fn<typeof fetch>();

beforeEach(() => {
  vi.stubGlobal('fetch', fetchMock);
});
afterEach(() => {
  vi.useRealTimers();
});

const sendBack = (body: object, status = 200) => fetchMock.mockResolvedValue(Response.json(body, { status }));
/** Returns the error of a failing request. */
const getError = (request: Promise<unknown>) =>
  request.then(
    () => expect.fail('The request worked.'),
    (error: unknown) => error as ApiError,
  );
const readCall = () => {
  const [address, options] = fetchMock.mock.lastCall ?? [];
  return { address, method: options?.method, body: options?.body, headers: new Headers(options?.headers) };
};

describe('a request', () => {
  it('sends snake_case and returns camelCase', async () => {
    const meta = { limit: 20, next_cursor: 'abc' };
    sendBack({ success: true, message: 'Note saved.', data: { created_at: '2026-12-19T13:05:00Z' }, meta });
    const answer = await api.post('/notes', { isPinned: true }, { requestKey: 'key-1' });
    expect(answer).toEqual({
      data: { createdAt: '2026-12-19T13:05:00Z' },
      message: 'Note saved.',
      meta: { limit: 20, nextCursor: 'abc' },
    });
    const { address, method, body, headers } = readCall();
    expect([address, method, body]).toEqual(['/api/v1/notes', 'POST', '{"is_pinned":true}']);
    expect(headers.get('content-type')).toBe('application/json');
    expect(headers.get('idempotency-key')).toBe('key-1');
  });

  it('sends no body and no key when there is none, and returns null for a missing meta', async () => {
    sendBack({ success: true, message: 'Note deleted.', data: null });
    expect(await api.delete('/notes/1')).toEqual({ data: null, message: 'Note deleted.', meta: null });
    const { method, body, headers } = readCall();
    expect([method, body]).toEqual(['DELETE', null]);
    expect(headers.has('content-type')).toBe(false);
    expect(headers.has('idempotency-key')).toBe(false);
  });

  it('uses BACKEND_URL on the server side', async () => {
    vi.stubGlobal('window', undefined);
    sendBack({ success: true, message: '', data: [] });
    await api.get('/notes', { query: { limit: 5 } });
    expect(readCall().address).toBe('http://127.0.0.1:4000/api/v1/notes?limit=5');
  });
});

describe('buildUrl', () => {
  it('builds a URL', () => {
    const query = { search: 'a b&c', isPinned: true, tags: ['x', 'y'], cursor: undefined, sort: '-createdAt' };
    expect(buildUrl('/notes', query)).toBe(
      '/api/v1/notes?search=a+b%26c&is_pinned=true&tags=x&tags=y&sort=-created_at',
    );
  });

  it('leaves empty values out, and keeps 0 and false', () => {
    const query = { search: '', cursor: null, tags: [], from: new Date(0), limit: 0, isPinned: false };
    expect(buildUrl('/notes', query)).toBe('/api/v1/notes?from=1970-01-01T00%3A00%3A00.000Z&limit=0&is_pinned=false');
    expect(buildUrl('/notes', {})).toBe('/api/v1/notes');
    expect(buildUrl('/notes')).toBe('/api/v1/notes');
  });
});

describe('a request that fails', () => {
  it('throws an ApiError with the message, the fields in camelCase and the request id', async () => {
    const errors = [{ field: 'home_address.postal_code', message: 'This is required.' }];
    sendBack({ success: false, message: 'Please check the marked fields.', data: null, errors, request_id: 'r1' }, 422);
    const error = await getError(api.post('/notes', {}));
    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({
      message: 'Please check the marked fields.',
      statusCode: 422,
      errors: [{ field: 'homeAddress.postalCode', message: 'This is required.' }],
      requestId: 'r1',
      isNetworkError: false,
    });
  });

  it.each([
    ['the backend is off', 500, 'Internal Server Error', 'text/plain'],
    ['a page comes back', 502, '<html></html>', 'text/html'],
    ['broken JSON comes back', 500, '{"success":', 'application/json'],
  ])('gives one clear sentence when %s', async (_name, status, text, type) => {
    fetchMock.mockResolvedValue(new Response(text, { status, headers: { 'content-type': type } }));
    const error = await getError(api.get('/notes'));
    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({ message: messages.common.serverNotAnswering, statusCode: status, errors: [] });
  });

  it('says "something went wrong" for JSON that is not from our server', async () => {
    sendBack({ error: { code: 7 } }, 503);
    expect(await getError(api.get('/notes'))).toMatchObject({ message: messages.common.unexpected, statusCode: 503 });
  });

  it('shows the same message without a connection, with isNetworkError true', async () => {
    fetchMock.mockRejectedValue(new TypeError('Failed to fetch'));
    const error = await getError(api.get('/notes'));
    expect(error).toMatchObject({
      message: messages.common.serverNotAnswering,
      statusCode: null,
      requestId: null,
      isNetworkError: true,
    });
  });

  it('gives up after 20 seconds', async () => {
    vi.useFakeTimers();
    fetchMock.mockImplementation(waitForAbort);
    const isFinished = vi.fn();
    const request = getError(api.get('/notes')).finally(isFinished);
    await vi.advanceTimersByTimeAsync(19_999);
    expect(isFinished).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(1);
    expect(await request).toMatchObject({ message: messages.common.serverNotAnswering, isNetworkError: true });
  });

  it('leaves no timer behind', async () => {
    vi.useFakeTimers();
    sendBack({ success: true, message: 'Done.', data: null });
    await api.get('/notes', { signal: new AbortController().signal });
    expect(vi.getTimerCount()).toBe(0);
  });

  it('works on a phone that is a few years old', async () => {
    // Safari has it since 17.4, and some iPhones are stuck on 16.
    vi.spyOn(AbortSignal, 'any').mockImplementation(() => {
      throw new TypeError('AbortSignal.any is not a function');
    });
    sendBack({ success: true, message: 'Done.', data: 1 });
    expect(await api.get('/notes')).toMatchObject({ data: 1 });
  });

  it('passes on a request that the page cancelled, without an error text', async () => {
    const page = new AbortController();
    fetchMock.mockImplementation(waitForAbort);
    const request = getError(api.get('/notes', { signal: page.signal }));
    page.abort();
    const error = await request;
    expect(error).not.toBeInstanceOf(ApiError);
    expect(error.name).toBe('AbortError');
    expect(fetchMock.mock.lastCall?.[1]?.signal?.aborted).toBe(true);
  });

  it('is cancelled from the start when the page has already gone', async () => {
    fetchMock.mockImplementation((_address, options) => {
      options?.signal?.throwIfAborted();
      return Promise.resolve(Response.json({}));
    });
    expect((await getError(api.get('/notes', { signal: AbortSignal.abort() }))).name).toBe('AbortError');
  });
});

/** Behaves like the real fetch and only ends when its signal is aborted. */
function waitForAbort(_address: unknown, options?: RequestInit): Promise<Response> {
  return new Promise((_resolve, reject) => {
    options?.signal?.addEventListener('abort', () => {
      reject(options.signal?.reason as Error);
    });
  });
}

import { act, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { api } from '@/helpers/api';
import { useApiMutation } from '@/hooks/use-api-mutation';
import { useApiQuery } from '@/hooks/use-api-query';
import { createAnswer } from '@tests/support/create-answer';
import { hold } from '@tests/support/hold';
import { renderHookWithData } from '@tests/support/render-with-data';

type Thing = { title: string };

const fetchMock = vi.fn<typeof fetch>();
const readKeys = () => fetchMock.mock.calls.map(([, options]) => new Headers(options?.headers).get('idempotency-key'));
const saveThing = (input: Thing, request: { requestKey: string }) => api.post<Thing>('/things', input, request);

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.stubGlobal('fetch', fetchMock);
  fetchMock.mockImplementation(() => Promise.resolve(createAnswer({ title: 'Milk' }, { status: 201 })));
});
afterEach(() => {
  vi.useRealTimers();
});

describe('one click', () => {
  it('sends one request key for two clicks within half a second, and one request', async () => {
    const { result } = renderHookWithData(() => useApiMutation({ send: saveThing }));
    const [first, second] = await act(() => {
      const clicks = [result.current.mutateAsync({ title: 'Milk' }), result.current.mutateAsync({ title: 'Milk' })];
      return Promise.all(clicks);
    });
    expect(second).toBe(first);
    // The first one is finished now, as with a server on the same computer.
    vi.advanceTimersByTime(499);
    expect(await act(() => result.current.mutateAsync({ title: 'Milk' }))).toBe(first);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(readKeys()[0]).toMatch(/^[\da-f]{32}$/);
  });

  it('uses a new key for the same input after half a second', async () => {
    const { result } = renderHookWithData(() => useApiMutation({ send: saveThing }));
    await act(() => result.current.mutateAsync({ title: 'Milk' }));
    vi.advanceTimersByTime(500);
    await act(() => result.current.mutateAsync({ title: 'Milk' }));
    expect(new Set(readKeys()).size).toBe(2);
  });

  it('uses a new key for other input at once', async () => {
    const { result } = renderHookWithData(() => useApiMutation({ send: saveThing }));
    await act(() =>
      Promise.all([result.current.mutateAsync({ title: 'Milk' }), result.current.mutateAsync({ title: 'Bread' })]),
    );
    expect(new Set(readKeys()).size).toBe(2);
  });

  it('counts a click as the same one for as long as the first is still running', async () => {
    const { promise, finish } = hold<Response>();
    fetchMock.mockReturnValue(promise);
    const { result } = renderHookWithData(() => useApiMutation({ send: saveThing }));
    act(() => {
      result.current.mutate({ title: 'Milk' });
    });
    vi.advanceTimersByTime(5000);
    act(() => {
      result.current.mutate({ title: 'Milk' });
    });
    await waitFor(() => {
      expect(result.current.isPending).toBe(true);
    });
    act(() => {
      finish(createAnswer({ title: 'Milk' }));
    });
    await waitFor(() => {
      expect(result.current.isPending).toBe(false);
    });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});

describe('a save that fails', () => {
  it('repeats a failed save with the same key', async () => {
    fetchMock.mockResolvedValueOnce(createAnswer(null, { status: 503 }));
    const { result } = renderHookWithData(() => useApiMutation({ send: saveThing }));
    const answer = await act(() => result.current.mutateAsync({ title: 'Milk' }));
    expect(answer.data).toEqual({ title: 'Milk' });
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(new Set(readKeys()).size).toBe(1);
  });

  it.each([
    ['nobody knows whether it was saved, so the key stays', 503, 1],
    ['the server refused it, so the next try is a new one', 422, 2],
  ])('when the user tries again later: %s', async (_name, status, keyCount) => {
    fetchMock.mockImplementation(() => Promise.resolve(createAnswer(null, { status })));
    const { result } = renderHookWithData(() => useApiMutation({ send: saveThing }));
    const save = () => act(() => result.current.mutateAsync({ title: 'Milk' }).catch(() => undefined));
    await save();
    vi.advanceTimersByTime(60_000);
    await save();
    expect(new Set(readKeys()).size).toBe(keyCount);
  });

  it('never repeats a 4xx', async () => {
    const errors = [{ field: 'title', message: 'This is required.' }];
    fetchMock.mockResolvedValue(createAnswer(null, { status: 422, message: 'Please check it.', errors }));
    const { result } = renderHookWithData(() => useApiMutation({ send: saveThing }));
    act(() => {
      result.current.mutate({ title: '' });
    });
    await waitFor(() => {
      expect(result.current.error).toMatchObject({ message: 'Please check it.', statusCode: 422 });
    });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    act(() => {
      result.current.reset();
    });
    await waitFor(() => {
      expect(result.current.error).toBeNull();
    });
  });
});

it('loads the lists again after a save, and hands over the answer with the input', async () => {
  const onSuccess = vi.fn();
  const { result } = renderHookWithData(() => ({
    list: useApiQuery({ queryKey: ['things', 'list'], load: (signal) => api.get<Thing>('/things', { signal }) }),
    other: useApiQuery({ queryKey: ['other'], load: (signal) => api.get<Thing>('/other', { signal }) }),
    save: useApiMutation({ send: saveThing, refresh: [['things']], onSuccess }),
  }));
  await waitFor(() => {
    expect(result.current.other.data && result.current.list.data).toEqual({ title: 'Milk' });
  });
  await act(() => result.current.save.mutateAsync({ title: 'Milk' }));
  const readAddresses = () => fetchMock.mock.calls.map(([address]) => address as string).sort();
  await waitFor(() => {
    expect(readAddresses()).toEqual(['/api/v1/other', '/api/v1/things', '/api/v1/things', '/api/v1/things']);
  });
  expect(onSuccess).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ message: 'Done.' }), { title: 'Milk' });
});

describe('a load', () => {
  const useThing = () => useApiQuery({ queryKey: ['things'], load: (signal) => api.get<Thing>('/things', { signal }) });

  it.each([
    ['no connection', () => Promise.reject(new TypeError('Failed to fetch')), 3],
    ['a 500', () => Promise.resolve(createAnswer(null, { status: 500 })), 3],
    ['a 404', () => Promise.resolve(createAnswer(null, { status: 404 })), 1],
  ])('repeats a load only for no connection and 5xx, at most twice: %s', async (_name, answer, count) => {
    fetchMock.mockImplementation(answer);
    const { result } = renderHookWithData(useThing);
    await waitFor(() => {
      expect(result.current.error).not.toBeNull();
    });
    expect(fetchMock).toHaveBeenCalledTimes(count);
  });

  it('tries it also when the browser thinks it is offline, because the server can be on this computer', async () => {
    vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false);
    const { result } = renderHookWithData(useThing);
    await waitFor(() => {
      expect(result.current.data).toEqual({ title: 'Milk' });
    });
  });

  it('waits until it is switched on', () => {
    renderHookWithData(() =>
      useApiQuery({ queryKey: ['things'], load: () => api.get<Thing>('/things'), isEnabled: false }),
    );
    expect(fetchMock).not.toHaveBeenCalled();
  });
});

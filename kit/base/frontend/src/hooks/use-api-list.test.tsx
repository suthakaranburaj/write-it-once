import { useQueryClient } from '@tanstack/react-query';
import { act, waitFor } from '@testing-library/react';
import { beforeEach, expect, it, vi } from 'vitest';
import { api } from '@/helpers/api';
import { useApiList } from '@/hooks/use-api-list';
import { createAnswer } from '@tests/support/create-answer';
import { hold } from '@tests/support/hold';
import { renderHookWithData } from '@tests/support/render-with-data';

const fetchMock = vi.fn<typeof fetch>();
const useThings = () =>
  useApiList({
    queryKey: ['things'],
    load: ({ cursor, signal }) => api.get<{ id: string }[]>('/things', { query: { cursor }, signal }),
  });
/** The next request waits until the test calls the function that this gives back. */
function answerLater(answer: Response) {
  const { promise, finish } = hold<Response>();
  fetchMock.mockReturnValueOnce(promise);
  return () => {
    finish(answer);
  };
}
const renderList = () => renderHookWithData(useThings);

beforeEach(() => {
  vi.stubGlobal('fetch', fetchMock);
});

it('loads more, and shows an item once that is on two pages', async () => {
  fetchMock.mockResolvedValueOnce(createAnswer([{ id: 'a' }, { id: 'b' }], { nextCursor: 'next' }));
  // Somebody added an item in the meantime, so b moved to the second page.
  const showSecondPage = answerLater(createAnswer([{ id: 'b' }, { id: 'c' }], { nextCursor: null }));
  const { result } = renderList();
  expect(result.current).toMatchObject({ state: 'loading', items: [], hasMore: false });
  await waitFor(() => {
    expect(result.current).toMatchObject({ state: 'ready', items: [{ id: 'a' }, { id: 'b' }], hasMore: true });
  });
  act(() => {
    result.current.loadMore();
    result.current.loadMore();
  });
  await waitFor(() => {
    expect(result.current.isLoadingMore).toBe(true);
  });
  showSecondPage();
  await waitFor(() => {
    expect(result.current.items).toEqual([{ id: 'a' }, { id: 'b' }, { id: 'c' }]);
  });
  expect(result.current).toMatchObject({ hasMore: false, isLoadingMore: false });
  act(() => {
    result.current.loadMore();
  });
  expect(fetchMock.mock.calls.map(([address]) => address)).toEqual(['/api/v1/things', '/api/v1/things?cursor=next']);
});

it('loads the next page after a reload that is still running, and loses neither', async () => {
  fetchMock.mockResolvedValueOnce(createAnswer([{ id: 'b' }], { nextCursor: 'old' }));
  const { result } = renderHookWithData(() => ({ list: useThings(), queryClient: useQueryClient() }));
  await waitFor(() => {
    expect(result.current.list.state).toBe('ready');
  });
  const finishReload = answerLater(createAnswer([{ id: 'a' }], { nextCursor: 'new' }));
  fetchMock.mockResolvedValueOnce(createAnswer([{ id: 'b' }], { nextCursor: null }));
  act(() => {
    void result.current.queryClient.invalidateQueries({ queryKey: ['things'] });
  });
  await waitFor(() => {
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });
  act(() => {
    result.current.list.loadMore();
  });
  finishReload();
  await waitFor(() => {
    expect(result.current.list).toMatchObject({ items: [{ id: 'a' }, { id: 'b' }], hasMore: false });
  });
  expect(fetchMock.mock.lastCall?.[0]).toBe('/api/v1/things?cursor=new');
});

it('keeps the items when loading more fails, and loadMore tries again', async () => {
  fetchMock.mockResolvedValueOnce(createAnswer([{ id: 'a' }], { nextCursor: 'next' }));
  fetchMock.mockResolvedValueOnce(createAnswer(null, { status: 400 }));
  fetchMock.mockResolvedValueOnce(createAnswer([{ id: 'b' }], { nextCursor: null }));
  const { result } = renderList();
  await waitFor(() => {
    expect(result.current.state).toBe('ready');
  });
  act(() => {
    result.current.loadMore();
  });
  await waitFor(() => {
    expect(result.current.error).not.toBeNull();
  });
  expect(result.current).toMatchObject({ state: 'ready', items: [{ id: 'a' }], hasMore: true });
  act(() => {
    result.current.loadMore();
  });
  await waitFor(() => {
    expect(result.current).toMatchObject({ error: null, items: [{ id: 'a' }, { id: 'b' }] });
  });
});

it('loadMore also tries again when the first page failed', async () => {
  fetchMock.mockResolvedValueOnce(createAnswer(null, { status: 400, message: 'No.' }));
  fetchMock.mockResolvedValueOnce(createAnswer([], { nextCursor: null }));
  const { result } = renderList();
  await waitFor(() => {
    expect(result.current).toMatchObject({ state: 'error', error: { message: 'No.' } });
  });
  act(() => {
    result.current.loadMore();
  });
  await waitFor(() => {
    expect(result.current).toMatchObject({ state: 'empty', error: null });
  });
});

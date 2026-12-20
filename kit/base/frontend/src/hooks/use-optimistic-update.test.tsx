import { act, waitFor } from '@testing-library/react';
import { beforeEach, expect, it, vi } from 'vitest';
import { api } from '@/helpers/api';
import { useApiQuery } from '@/hooks/use-api-query';
import { useOptimisticUpdate } from '@/hooks/use-optimistic-update';
import { createAnswer } from '@tests/support/create-answer';
import { hold } from '@tests/support/hold';
import { renderHookWithData } from '@tests/support/render-with-data';

type Thing = { isDone: boolean };

const fetchMock = vi.fn<typeof fetch>();
const queryKey = ['things', 'one'];
let isDone = false;
let answerLoad: () => Promise<Response>;
let answerChange: () => Promise<Response>;

beforeEach(() => {
  isDone = false;
  shown = [];
  answerLoad = () => Promise.resolve(createAnswer({ is_done: isDone }));
  vi.stubGlobal('fetch', fetchMock);
  fetchMock.mockImplementation((_address, options) => (options?.method === 'PATCH' ? answerChange() : answerLoad()));
});

/** Everything that was on the screen, in order. */
let shown: unknown[] = [];

async function renderThing() {
  const { result } = renderHookWithData(() => {
    const hooks = useThing();
    shown.push(hooks.thing.data);
    return hooks;
  });
  await waitFor(() => {
    expect(result.current.thing.data).toEqual({ isDone: false });
  });
  return result;
}

function useThing() {
  return {
    thing: useApiQuery({ queryKey, load: (signal) => api.get<Thing>('/things/1', { signal }) }),
    update: useOptimisticUpdate({
      queryKey,
      send: (input: Thing, request) => api.patch<Thing>('/things/1', input, request),
      change: (old: Thing, input) => ({ ...old, ...input }),
    }),
  };
}

it('shows a change at once', async () => {
  const { promise, finish } = hold<Response>();
  answerChange = () => promise;
  const result = await renderThing();
  act(() => {
    result.current.update.mutate({ isDone: true });
  });
  await waitFor(() => {
    expect(result.current).toMatchObject({ thing: { data: { isDone: true } }, update: { isPending: true } });
  });
  act(() => {
    isDone = true;
    finish(createAnswer({ is_done: true }));
  });
  await waitFor(() => {
    expect(result.current.update.isPending).toBe(false);
  });
  expect(result.current.thing.data).toEqual({ isDone: true });
});

it('shows a change at once and undoes it on an error', async () => {
  answerChange = () => Promise.resolve(createAnswer(null, { status: 503, message: 'No.' }));
  const result = await renderThing();
  // Loading again doesn't work either, so only the undo can bring the old data back.
  answerLoad = () => Promise.resolve(createAnswer(null, { status: 404 }));
  act(() => {
    result.current.update.mutate({ isDone: true });
  });
  await waitFor(() => {
    expect(result.current.update.error).toMatchObject({ message: 'No.' });
  });
  expect(shown).toContainEqual({ isDone: true });
  expect(result.current.thing.data).toEqual({ isDone: false });
});

it('only saves when nothing is loaded yet', async () => {
  answerChange = () => Promise.resolve(createAnswer({ is_done: true }));
  const change = vi.fn((old: Thing) => old);
  const { result } = renderHookWithData(() =>
    useOptimisticUpdate({
      queryKey,
      send: (input: Thing, request) => api.patch<Thing>('/things/1', input, request),
      change,
    }),
  );
  const answer = await act(() => result.current.mutateAsync({ isDone: true }));
  expect(answer.data).toEqual({ isDone: true });
  expect(change).not.toHaveBeenCalled();
});

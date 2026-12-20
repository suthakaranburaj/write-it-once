import { act, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { api } from '@/helpers/api';
import { useApiQuery } from '@/hooks/use-api-query';
import { useOptimisticUpdate } from '@/hooks/use-optimistic-update';
import { createAnswer } from '@tests/support/create-answer';
import { hold } from '@tests/support/hold';
import { renderHookWithData } from '@tests/support/render-with-data';

type Thing = { isDone: boolean; isPinned?: boolean };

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
    // Another component that changes the same data, for example a second button.
    pin: useOptimisticUpdate({
      queryKey,
      send: (input: { isPinned: boolean }, request) => api.patch<Thing>('/things/1', input, request),
      change: (old: Thing, input) => ({ ...old, ...input }),
    }),
  };
}

/** Starts two changes right after each other, and gives a function for the answer of each. */
async function changeTwice(result: Awaited<ReturnType<typeof renderThing>>) {
  const answers = [hold<Response>(), hold<Response>()] as const;
  let count = 0;
  answerChange = () => answers[count++]?.promise ?? Promise.reject(new Error('One change too many'));
  act(() => {
    result.current.update.mutate({ isDone: true });
  });
  await waitFor(() => {
    expect(count).toBe(1);
  });
  act(() => {
    result.current.pin.mutate({ isPinned: true });
  });
  await waitFor(() => {
    expect(count).toBe(2);
  });
  expect(result.current.thing.data).toEqual({ isDone: true, isPinned: true });
  return answers;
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

describe('two changes at once', () => {
  const refused = () => createAnswer(null, { status: 422, message: 'No.' });

  it('both fail: the old data is back', async () => {
    const result = await renderThing();
    const [first, second] = await changeTwice(result);
    answerLoad = () => Promise.resolve(createAnswer(null, { status: 404 }));
    act(() => {
      first.finish(refused());
    });
    await waitFor(() => {
      expect(result.current.thing.data).toEqual({ isDone: false, isPinned: true });
    });
    act(() => {
      second.finish(refused());
    });
    await waitFor(() => {
      expect(result.current.thing.data).toEqual({ isDone: false });
    });
  });

  it('the second fails: only the first stays', async () => {
    const result = await renderThing();
    const [first, second] = await changeTwice(result);
    answerLoad = () => Promise.resolve(createAnswer(null, { status: 404 }));
    act(() => {
      first.finish(createAnswer({}));
    });
    await waitFor(() => {
      expect(result.current.update.isPending).toBe(false);
    });
    act(() => {
      second.finish(refused());
    });
    await waitFor(() => {
      expect(result.current.thing.data).toEqual({ isDone: true });
    });
  });

  it('the first is saved: the second stays on the screen, and everything loads again after the last one', async () => {
    const result = await renderThing();
    const [first, second] = await changeTwice(result);
    const loads = vi.fn(() => Promise.resolve(createAnswer({ is_done: true, is_pinned: true, from: 'server' })));
    answerLoad = loads;
    act(() => {
      first.finish(createAnswer({}));
    });
    await waitFor(() => {
      expect(result.current.update.isPending).toBe(false);
    });
    expect(loads).not.toHaveBeenCalled();
    expect(result.current.thing.data).toEqual({ isDone: true, isPinned: true });
    act(() => {
      second.finish(createAnswer({}));
    });
    await waitFor(() => {
      expect(result.current.thing.data).toEqual({ isDone: true, isPinned: true, from: 'server' });
    });
    expect(loads).toHaveBeenCalledTimes(1);
  });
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

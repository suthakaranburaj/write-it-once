import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { ApiError } from '@/helpers/api-error';
import { useAsyncAction } from '@/hooks/use-async-action';
import { messages } from '@/messages/messages';
import { hold } from '@tests/support/hold';

const action = vi.fn<(id: string) => Promise<string>>();

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  action.mockImplementation((id) => Promise.resolve(`done ${id}`));
});
afterEach(() => {
  vi.useRealTimers();
});

/** Starts the action and keeps it pending until the test finishes it. */
function holdAction() {
  const { promise, finish } = hold<string>();
  action.mockReturnValueOnce(promise);
  return finish;
}

it('reports that it is running, and returns the result', async () => {
  const finish = holdAction();
  const { result } = renderHook(() => useAsyncAction(action));
  let answer: Promise<string | undefined> | undefined;
  act(() => {
    answer = result.current.run('a');
  });
  expect(result.current).toMatchObject({ isRunning: true, error: null });
  await act(async () => {
    finish('done');
    expect(await answer).toBe('done');
  });
  expect(result.current.isRunning).toBe(false);
});

it('runs once on a double click, even a quick one', async () => {
  const { result } = renderHook(() => useAsyncAction(action));
  const answers = await act(() => Promise.all([result.current.run('a'), result.current.run('a')]));
  expect(answers).toEqual(['done a', undefined]);
  vi.advanceTimersByTime(499);
  await act(() => result.current.run('a'));
  expect(action).toHaveBeenCalledTimes(1);
  await act(() => result.current.run('b'));
  vi.advanceTimersByTime(500);
  await act(() => result.current.run('b'));
  expect(action).toHaveBeenCalledTimes(3);
});

it('clears the error when the next try starts', async () => {
  action.mockRejectedValueOnce(new ApiError('This note does not exist.', { statusCode: 404 }));
  const { result } = renderHook(() => useAsyncAction(action));
  expect(await act(() => result.current.run('a'))).toBeUndefined();
  expect(result.current).toMatchObject({ isRunning: false, error: 'This note does not exist.' });
  const finish = holdAction();
  act(() => {
    void result.current.run('a');
  });
  expect(result.current).toMatchObject({ isRunning: true, error: null });
  await act(async () => {
    finish('done');
    await Promise.resolve();
  });
  expect(action).toHaveBeenCalledTimes(2);
});

it('hides the text of a bug from the user, and shows it to the developer', async () => {
  const bug = new TypeError('x is undefined');
  const report = vi.fn();
  vi.stubGlobal('reportError', report);
  action.mockRejectedValueOnce(bug);
  const { result } = renderHook(() => useAsyncAction(action));
  await act(() => result.current.run('a'));
  expect(result.current.error).toBe(messages.common.unexpected);
  expect(report).toHaveBeenCalledExactlyOnceWith(bug);
});

it('sets no state after the page is gone', async () => {
  const problems = vi.spyOn(console, 'error');
  const finish = holdAction();
  const { result, unmount } = renderHook(() => useAsyncAction(action));
  let answer: Promise<string | undefined> | undefined;
  act(() => {
    answer = result.current.run('a');
  });
  unmount();
  finish('done');
  expect(await answer).toBe('done');
  expect(problems).not.toHaveBeenCalled();
});

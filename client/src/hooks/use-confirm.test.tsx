import { act, renderHook } from '@testing-library/react';
import { expect, it } from 'vitest';
import { useConfirm } from '@/hooks/use-confirm';

function askQuestion(question: string, ask: (question: string) => Promise<boolean>) {
  let answer = Promise.resolve(false);
  act(() => {
    answer = ask(question);
  });
  return answer;
}

it.each([true, false])('shows the question and returns the answer %s', async (isYes) => {
  const { result } = renderHook(useConfirm);
  expect(result.current.question).toBeNull();
  const answer = askQuestion('Delete this note?', result.current.ask);
  expect(result.current.question).toBe('Delete this note?');
  act(() => {
    result.current.answer(isYes);
  });
  expect(await answer).toBe(isYes);
  expect(result.current.question).toBeNull();
});

it('ask() returns false when a second question comes before the answer', async () => {
  const { result } = renderHook(useConfirm);
  const first = askQuestion('Delete A?', result.current.ask);
  const second = askQuestion('Delete B?', result.current.ask);
  expect(await first).toBe(false);
  expect(result.current.question).toBe('Delete B?');
  act(() => {
    result.current.answer(true);
  });
  expect(await second).toBe(true);
});

it('returns false when the page is gone', async () => {
  const { result, unmount } = renderHook(useConfirm);
  const answer = askQuestion('Delete A?', result.current.ask);
  unmount();
  expect(await answer).toBe(false);
});

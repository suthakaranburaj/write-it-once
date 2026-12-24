import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { useDebouncedSearch } from '@/hooks/use-debounced-search';

beforeEach(() => {
  vi.useFakeTimers();
});
afterEach(() => {
  vi.useRealTimers();
});

type Options = Parameters<typeof useDebouncedSearch>[0];

function renderSearch(options?: Options) {
  const { result, unmount } = renderHook(() => useDebouncedSearch(options));
  const type = (text: string) => {
    act(() => {
      result.current.setText(text);
    });
  };
  const wait = (ms: number) => {
    act(() => {
      vi.advanceTimersByTime(ms);
    });
  };
  return { result, unmount, type, wait };
}

it('searches after the user stops typing, and immediately when the field is cleared', () => {
  const { result, type, wait } = renderSearch();
  expect(result.current).toMatchObject({ text: '', search: '' });
  type('mi');
  wait(299);
  type('milk ');
  wait(299);
  expect(result.current).toMatchObject({ text: 'milk ', search: '' });
  wait(1);
  expect(result.current).toMatchObject({ text: 'milk ', search: 'milk' });
  type('');
  expect(result.current).toMatchObject({ text: '', search: '' });
  // The old term must not come back while the next one is being typed.
  type('b');
  expect(result.current.search).toBe('');
});

it('starts with a word from the URL, and waits for the given delay', () => {
  const { result, type, wait } = renderSearch({ initial: 'milk', waitMs: 50 });
  expect(result.current).toMatchObject({ text: 'milk', search: 'milk' });
  type('bread');
  wait(50);
  expect(result.current.search).toBe('bread');
});

it('sets no state after the page is gone', () => {
  const problems = vi.spyOn(console, 'error');
  const { unmount, type } = renderSearch();
  type('milk');
  unmount();
  vi.advanceTimersByTime(1000);
  expect(problems).not.toHaveBeenCalled();
});

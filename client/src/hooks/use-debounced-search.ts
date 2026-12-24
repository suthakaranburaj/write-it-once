import { useState } from 'react';
import { useDebounceValue } from 'usehooks-ts';
import { SEARCH_WAIT_MS } from '@/constants/limits';

type Options = { initial?: string; waitMs?: number };

/**
 * Manages a search field: `text` is what the field shows, and `search` follows once the user stops typing.
 * @words debounce, filter, typing, find
 */
export function useDebouncedSearch({ initial = '', waitMs = SEARCH_WAIT_MS }: Options = {}) {
  const [text, showText] = useState(initial);
  const [search, setSearch] = useDebounceValue(initial.trim(), waitMs);

  const setText = (next: string): void => {
    showText(next);
    setSearch(next.trim());
    if (next.trim() === '') setSearch.flush();
  };
  return { text, setText, search };
}

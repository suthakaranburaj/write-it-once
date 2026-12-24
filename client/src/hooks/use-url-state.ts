import { useSearchParams } from 'next/navigation';

/**
 * Keeps filters in the URL, so that a reload or a shared link shows the same list. Wrap the component that uses it in
 * <Suspense>. Otherwise the Next.js build fails, because the query string isn't known at build time.
 * @words filter, query, params, search, address
 */
export function useUrlState<T extends Record<string, string>>(defaults: T): [T, (changes: Partial<T>) => void] {
  const params = useSearchParams();
  const names = Object.keys(defaults);
  const state = Object.fromEntries(names.map((name) => [name, params.get(name) ?? defaults[name]])) as T;

  const change = (changes: Partial<T>): void => {
    // Reads the current URL rather than `params`, so that two changes in quick succession both count.
    const address = new URL(window.location.href);
    for (const [name, value] of Object.entries<string | undefined>(changes)) {
      if (value === undefined || value === defaults[name]) address.searchParams.delete(name);
      else address.searchParams.set(name, value);
    }
    window.history.replaceState(null, '', address);
  };
  return [state, change];
}

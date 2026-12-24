import { useSearchParams } from 'next/navigation';

/**
 * Keeps filters in the address, so that a reload or a shared link shows the same list. Put <Suspense> around the
 * component that uses this. Otherwise Next.js stops the build, because it can't know the address before.
 * @words filter, query, params, search, address
 */
export function useUrlState<T extends Record<string, string>>(defaults: T): [T, (changes: Partial<T>) => void] {
  const params = useSearchParams();
  const names = Object.keys(defaults);
  const state = Object.fromEntries(names.map((name) => [name, params.get(name) ?? defaults[name]])) as T;

  const change = (changes: Partial<T>): void => {
    // From the address and not from `params`, so that two changes right after each other both count.
    const address = new URL(window.location.href);
    for (const [name, value] of Object.entries<string | undefined>(changes)) {
      if (value === undefined || value === defaults[name]) address.searchParams.delete(name);
      else address.searchParams.set(name, value);
    }
    window.history.replaceState(null, '', address);
  };
  return [state, change];
}

import type { QueryKey } from '@tanstack/react-query';

/**
 * Creates the query keys of one feature. `all` covers everything that belongs to it.
 * @words cache, name, refresh, list
 */
export function createQueryKeys<const F extends string>(feature: F) {
  return {
    all: [feature] as const,
    list: (query: object = {}): QueryKey => [feature, 'list', query],
    one: (id: string): QueryKey => [feature, 'one', id],
  };
}

/**
 * The query keys of all features, one line each. Mutations use them to say what has to be reloaded.
 * @words cache, refresh, invalidate, reload
 */
export const queryKeys = {
  notes: createQueryKeys('notes'),
};

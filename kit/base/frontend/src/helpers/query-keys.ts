import type { QueryKey } from '@tanstack/react-query';

/**
 * Makes the names under which the data of one feature is stored. `all` stands for everything of the feature.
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
 * The names of all loaded data, one line for each feature. A save uses them to say what has to load again.
 * @words cache, refresh, invalidate, reload
 */
export const queryKeys = {
  notes: createQueryKeys('notes'),
};

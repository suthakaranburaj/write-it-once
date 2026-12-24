export type ListState = 'loading' | 'error' | 'empty' | 'ready';

/**
 * Returns which of the four states a list is in. A list that has items stays visible even if reloading it failed.
 * @words loading, empty, error, show
 */
export function getListState(list: { isPending: boolean; error: unknown; items: unknown[] }): ListState {
  if (list.items.length > 0) return 'ready';
  if (list.isPending) return 'loading';
  return list.error ? 'error' : 'empty';
}

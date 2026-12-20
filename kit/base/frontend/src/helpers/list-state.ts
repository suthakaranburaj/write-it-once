export type ListState = 'loading' | 'error' | 'empty' | 'ready';

/**
 * Says which of its four states a list shows. A list with items stays visible, also when loading it again failed.
 * @words loading, empty, error, show
 */
export function getListState(list: { isPending: boolean; error: unknown; items: unknown[] }): ListState {
  if (list.items.length > 0) return 'ready';
  if (list.isPending) return 'loading';
  return list.error ? 'error' : 'empty';
}

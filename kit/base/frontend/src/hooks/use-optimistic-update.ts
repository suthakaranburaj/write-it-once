import { hashKey, type QueryClient, type QueryKey, useQueryClient } from '@tanstack/react-query';
import { type Send, useApiMutation } from '@/hooks/use-api-mutation';

type Options<TInput, TData, TCache> = {
  send: Send<TInput, TData>;
  /** The queryKey of the useApiQuery that shows the data. */
  queryKey: QueryKey;
  /** Returns an updated copy of the data currently shown. */
  change: (old: TCache, input: TInput) => TCache;
};
/** The last saved data plus the changes still in flight. The user sees both combined. */
type Running = { saved: unknown; changes: ((old: unknown) => unknown)[] };

// Shared by all components, because two of them can change the same data at once.
const runningUpdates = new WeakMap<QueryClient, Map<string, Running>>();

/**
 * Like useApiMutation, but shows the change immediately and rolls it back if saving fails.
 * @words instant, toggle, like, undo
 */
export function useOptimisticUpdate<TInput, TData, TCache>({ send, queryKey, change }: Options<TInput, TData, TCache>) {
  const queryClient = useQueryClient();
  const showChange = async (input: TInput) => {
    // A response that is still in flight would bring back the old data.
    await queryClient.cancelQueries({ queryKey, exact: true });
    return startChange(queryClient, queryKey, (old) => change(old as TCache, input));
  };
  return useApiMutation({ send, onStart: showChange });
}

/** Shows a change, and returns the function that confirms or reverts it. */
function startChange(queryClient: QueryClient, queryKey: QueryKey, change: (old: unknown) => unknown) {
  const updates = runningUpdates.get(queryClient) ?? new Map<string, Running>();
  runningUpdates.set(queryClient, updates);
  const name = hashKey(queryKey);
  const shown = queryClient.getQueryData(queryKey);
  // undefined means nothing is loaded yet, so there is nothing to change.
  const apply = (old: unknown) => (old === undefined ? undefined : change(old));
  queryClient.setQueryData(queryKey, apply(shown));
  const running = updates.get(name) ?? { saved: shown, changes: [] };
  running.changes.push(apply);
  updates.set(name, running);

  return (isSaved: boolean) => {
    running.changes = running.changes.filter((one) => one !== apply);
    if (isSaved) running.saved = apply(running.saved);
    else
      queryClient.setQueryData(
        queryKey,
        running.changes.reduce((data, next) => next(data), running.saved),
      );
    if (running.changes.length > 0) return;
    // Only after the last change, because an earlier reload would briefly hide the others.
    updates.delete(name);
    void queryClient.invalidateQueries({ queryKey });
  };
}

import { hashKey, type QueryClient, type QueryKey, useQueryClient } from '@tanstack/react-query';
import { type Send, useApiMutation } from '@/hooks/use-api-mutation';

type Options<TInput, TData, TCache> = {
  send: Send<TInput, TData>;
  /** The queryKey of the useApiQuery that shows the data. */
  queryKey: QueryKey;
  /** Gives a changed copy of what is shown now. */
  change: (old: TCache, input: TInput) => TCache;
};
/** What is saved, and the changes that are still on their way. The user sees both together. */
type Running = { saved: unknown; changes: ((old: unknown) => unknown)[] };

// For all components together, because two of them can change the same data at once.
const runningUpdates = new WeakMap<QueryClient, Map<string, Running>>();

/**
 * Like useApiMutation, but the user sees the change at once. When saving fails, the old data comes back.
 * @words instant, toggle, like, undo
 */
export function useOptimisticUpdate<TInput, TData, TCache>({ send, queryKey, change }: Options<TInput, TData, TCache>) {
  const queryClient = useQueryClient();
  const showChange = async (input: TInput) => {
    // An answer that is still on its way would show the old data again.
    await queryClient.cancelQueries({ queryKey, exact: true });
    return startChange(queryClient, queryKey, (old) => change(old as TCache, input));
  };
  return useApiMutation({ send, onStart: showChange });
}

/** Shows a change, and gives back what has to happen when it is saved or refused. */
function startChange(queryClient: QueryClient, queryKey: QueryKey, change: (old: unknown) => unknown) {
  const updates = runningUpdates.get(queryClient) ?? new Map<string, Running>();
  runningUpdates.set(queryClient, updates);
  const name = hashKey(queryKey);
  const shown = queryClient.getQueryData(queryKey);
  // undefined means that nothing is loaded yet, and then there is nothing to change.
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
    // Only after the last one, because loading again earlier would hide the others for a moment.
    updates.delete(name);
    void queryClient.invalidateQueries({ queryKey });
  };
}

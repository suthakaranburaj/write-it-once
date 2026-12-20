import { type QueryKey, useQueryClient } from '@tanstack/react-query';
import { type Send, useApiMutation } from '@/hooks/use-api-mutation';

type Options<TInput, TData, TCache> = {
  send: Send<TInput, TData>;
  /** The queryKey of the useApiQuery that shows the data. */
  queryKey: QueryKey;
  /** Gives a changed copy of what is shown now. */
  change: (old: TCache, input: TInput) => TCache;
};

/**
 * Like useApiMutation, but the user sees the change at once. When saving fails, the old data comes back.
 * @words instant, toggle, like, undo
 */
export function useOptimisticUpdate<TInput, TData, TCache>({ send, queryKey, change }: Options<TInput, TData, TCache>) {
  const queryClient = useQueryClient();
  const showChange = async (input: TInput) => {
    // An answer that is still on its way would show the old data again.
    await queryClient.cancelQueries({ queryKey, exact: true });
    const old = queryClient.getQueryData<TCache>(queryKey);
    if (old !== undefined) queryClient.setQueryData<TCache>(queryKey, change(old, input));
    return () => {
      queryClient.setQueryData(queryKey, old);
      void queryClient.invalidateQueries({ queryKey });
    };
  };
  return useApiMutation({ send, refresh: [queryKey], onStart: showChange });
}

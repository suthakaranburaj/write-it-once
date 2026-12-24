import { type QueryKey, useQuery, type UseQueryResult } from '@tanstack/react-query';
import type { ApiAnswer } from '@/helpers/api';
import type { ApiError } from '@/helpers/api-error';

type Options<T> = {
  queryKey: QueryKey;
  load: (signal: AbortSignal) => Promise<ApiAnswer<T>>;
  /** Pass false to wait, for example until an id is known. */
  isEnabled?: boolean;
};

/**
 * Loads and caches data for a component. Components with the same queryKey share one request.
 * @words load, get, fetch, cache
 */
export function useApiQuery<T>({ queryKey, load, isEnabled = true }: Options<T>): UseQueryResult<T, ApiError> {
  return useQuery<T, ApiError>({
    queryKey,
    queryFn: async ({ signal }) => (await load(signal)).data,
    enabled: isEnabled,
  });
}

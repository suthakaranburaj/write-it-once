import { type QueryKey, useQuery, type UseQueryResult } from '@tanstack/react-query';
import type { ApiAnswer } from '@/helpers/api';
import type { ApiError } from '@/helpers/api-error';

type Options<T> = {
  queryKey: QueryKey;
  load: (signal: AbortSignal) => Promise<ApiAnswer<T>>;
  /** false waits, for example until an id is known. */
  isEnabled?: boolean;
};

/**
 * Loads data for a component and keeps it, so that two components with the same queryKey load it once.
 * @words load, get, fetch, cache
 */
export function useApiQuery<T>({ queryKey, load, isEnabled = true }: Options<T>): UseQueryResult<T, ApiError> {
  return useQuery<T, ApiError>({
    queryKey,
    queryFn: async ({ signal }) => (await load(signal)).data,
    enabled: isEnabled,
  });
}

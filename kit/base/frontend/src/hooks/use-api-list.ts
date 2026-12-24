import { type QueryKey, useInfiniteQuery } from '@tanstack/react-query';
import { uniqBy } from 'es-toolkit';
import { useMemo } from 'react';
import type { ApiAnswer } from '@/helpers/api';
import type { ApiError } from '@/helpers/api-error';
import { getListState } from '@/helpers/list-state';

export type ListPage = { cursor: string | undefined; signal: AbortSignal };
type Options<T> = { queryKey: QueryKey; load: (page: ListPage) => Promise<ApiAnswer<T[]>> };

/**
 * Loads a list page by page. loadMore fetches the next page, or retries after an error.
 * @words pages, scroll, more, cursor
 */
export function useApiList<T extends { id: string }>({ queryKey, load }: Options<T>) {
  const list = useInfiniteQuery({
    queryKey,
    queryFn: ({ pageParam, signal }) => load({ cursor: pageParam, signal }),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (page) => page.meta?.nextCursor,
  });
  const { data, isPending, hasNextPage, isFetchingNextPage, isRefetching, refetch, fetchNextPage } = list;
  const error = list.error as ApiError | null;
  // An item can move to the next page while the user is reading, and then both pages contain it.
  const items = useMemo(() => uniqBy(data?.pages.flatMap((page) => page.data) ?? [], ({ id }) => id), [data]);

  const loadNext = async () => {
    // The list may be reloading after a save. Wait for that first, because one request would cancel the other.
    if (isRefetching) await refetch({ cancelRefetch: false });
    await fetchNextPage({ cancelRefetch: false });
  };
  return {
    items,
    state: getListState({ isPending, error, items }),
    error,
    hasMore: hasNextPage,
    isLoadingMore: isFetchingNextPage,
    loadMore: () => void loadNext(),
  };
}

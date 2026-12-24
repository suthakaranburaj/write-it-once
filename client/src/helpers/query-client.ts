import { QueryClient } from '@tanstack/react-query';
import { MAX_REPEATS } from '@/constants/limits';
import { mayWorkLater } from '@/helpers/api-error';

/**
 * Creates the TanStack Query client with our retry rules. Only the providers call this.
 * @words cache, tanstack, retry, provider
 */
export function createQueryClient(): QueryClient {
  const retry = (repeats: number, error: unknown) => repeats < MAX_REPEATS && mayWorkLater(error);
  // The server may run on this computer, so requests make sense even without an internet connection.
  const networkMode = 'always';
  return new QueryClient({ defaultOptions: { queries: { retry, networkMode }, mutations: { retry, networkMode } } });
}

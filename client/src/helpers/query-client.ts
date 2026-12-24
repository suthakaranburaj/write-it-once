import { QueryClient } from '@tanstack/react-query';
import { MAX_REPEATS } from '@/constants/limits';
import { mayWorkLater } from '@/helpers/api-error';

/**
 * Makes the store for loaded data, with the rules for repeating a request. The providers do this once.
 * @words cache, tanstack, retry, provider
 */
export function createQueryClient(): QueryClient {
  const retry = (repeats: number, error: unknown) => repeats < MAX_REPEATS && mayWorkLater(error);
  // The server can be on this computer, so a request makes sense without the internet too.
  const networkMode = 'always';
  return new QueryClient({ defaultOptions: { queries: { retry, networkMode }, mutations: { retry, networkMode } } });
}

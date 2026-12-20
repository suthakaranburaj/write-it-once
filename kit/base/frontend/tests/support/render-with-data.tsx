import { QueryClientProvider } from '@tanstack/react-query';
import { render, renderHook } from '@testing-library/react';
import type { ReactNode } from 'react';
import { createQueryClient } from '@/helpers/query-client';

/** Shows a component that loads or saves data, in a test. Replace fetch before that. */
export function renderWithData(component: ReactNode) {
  return render(component, { wrapper: createWrapper() });
}

/** Runs a hook that loads or saves data, in a test. Replace fetch before that. */
export function renderHookWithData<T>(hook: () => T) {
  return renderHook(hook, { wrapper: createWrapper() });
}

function createWrapper() {
  const queryClient = createQueryClient();
  const { queries, mutations } = queryClient.getDefaultOptions();
  // The same rules as in the browser, without the pause before a repeat.
  queryClient.setDefaultOptions({
    queries: { ...queries, retryDelay: 0 },
    mutations: { ...mutations, retryDelay: 0 },
  });
  return function Wrapper({ children }: { children: ReactNode }) {
    return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
  };
}

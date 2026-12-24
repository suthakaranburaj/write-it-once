'use client';

import { QueryClientProvider } from '@tanstack/react-query';
import { type ReactNode, useState } from 'react';
import { createQueryClient } from '@/helpers/query-client';

/** What every page needs around it. */
export function Providers({ children }: { children: ReactNode }) {
  // Not outside of the component: on the server, two visitors would share their data.
  const [queryClient] = useState(createQueryClient);
  return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
}

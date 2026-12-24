'use client';

import { QueryClientProvider } from '@tanstack/react-query';
import { type ReactNode, useState } from 'react';
import { createQueryClient } from '@/helpers/query-client';

/** The context every page needs. */
export function Providers({ children }: { children: ReactNode }) {
  // Created inside the component, because a module-level client would be shared between visitors on the server.
  const [queryClient] = useState(createQueryClient);
  return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
}

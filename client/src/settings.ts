import { DEFAULT_BACKEND_URL } from '@/constants/addresses';

/**
 * The settings of the frontend, the only place that reads them. Write every name out in full, because Next.js replaces
 * process.env.NEXT_PUBLIC_... as text. Only names with NEXT_PUBLIC_ have a value in the browser, where everybody can
 * read them.
 */
export const settings = {
  /** Only for code that runs on the server. In the browser, Next.js passes /api on by itself. */
  backendUrl: process.env.BACKEND_URL ?? DEFAULT_BACKEND_URL,
} as const;

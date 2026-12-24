import { DEFAULT_BACKEND_URL } from '@/constants/addresses';

/**
 * The frontend's settings, and the only place that reads them. Spell every name out in full, because Next.js replaces
 * process.env.NEXT_PUBLIC_... literally at build time. Only NEXT_PUBLIC_ names have a value in the browser, where
 * anyone can read them.
 */
export const settings = {
  /** For code that runs on the server. Requests from the browser are forwarded by Next.js. */
  backendUrl: process.env.BACKEND_URL ?? DEFAULT_BACKEND_URL,
} as const;

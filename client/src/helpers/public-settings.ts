import { parseEnv } from 'node:util';

const PUBLIC_NAME = /^(BACKEND_URL|CLIENT_PORT|NEXT_PUBLIC_.+)$/;

/**
 * Picks the settings the frontend may know from the text of .env. Empty ones count as missing.
 * @words env, environment, secret, config
 */
export function readPublicSettings(envText: string): Record<string, string> {
  const entries = Object.entries(parseEnv(envText));
  return Object.fromEntries(entries.filter(([name, value]) => PUBLIC_NAME.test(name) && value)) as Record<
    string,
    string
  >;
}

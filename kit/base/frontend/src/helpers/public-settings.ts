import { parseEnv } from 'node:util';

const PUBLIC_NAME = /^(BACKEND_URL|CLIENT_PORT|NEXT_PUBLIC_.+)$/;

/**
 * Takes only the settings that the frontend may know out of the text of .env. An empty one counts as missing.
 * @words env, environment, secret, config
 */
export function readPublicSettings(envText: string): Record<string, string> {
  const entries = Object.entries(parseEnv(envText));
  return Object.fromEntries(entries.filter(([name, value]) => PUBLIC_NAME.test(name) && value)) as Record<
    string,
    string
  >;
}

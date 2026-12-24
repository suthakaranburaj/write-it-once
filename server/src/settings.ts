import { existsSync } from 'node:fs';
import { loadEnvFile } from 'node:process';
import { fileURLToPath } from 'node:url';
import { z } from 'zod';
import { StartError } from '@/helpers/errors';
import { messages } from '@/messages';

export type Settings = Readonly<{
  environment: 'development' | 'test' | 'production';
  serverHost: string;
  serverPort: number;
  databaseUrl: string;
  allowedOrigins: readonly string[];
  trustedProxies: number;
  logLevel: 'fatal' | 'error' | 'warn' | 'info' | 'debug';
}>;

const ENV_FILE = fileURLToPath(new URL('../../.env', import.meta.url));

const settingsSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  SERVER_HOST: z.string().default('127.0.0.1'),
  SERVER_PORT: z.coerce.number().int().min(1).max(65_535).default(4000),
  DATABASE_URL: z.string(),
  ALLOWED_ORIGINS: z.string().default('http://localhost:3000'),
  TRUSTED_PROXIES: z.coerce.number().int().min(0).max(5).default(0),
  LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'info', 'debug']).default('info'),
});

let loadedSettings: Settings | undefined;

/**
 * Checks the settings and gives them their types. An error names every wrong setting, but never its value.
 * @words environment, env, check
 */
export function readSettings(source: Record<string, string | undefined>): Settings {
  const filled = Object.fromEntries(Object.entries(source).filter(([, value]) => value?.trim()));
  const result = settingsSchema.safeParse(filled);
  if (!result.success) {
    const names = new Set(result.error.issues.map((issue) => issue.path[0] as keyof typeof settingsSchema.shape));
    const problems = [...names].map((name) => `${name} (${messages.server.settings[name]})`);
    throw new StartError(messages.server.wrongSettings(problems.join(', ')));
  }
  const settings = result.data;
  return {
    environment: settings.NODE_ENV,
    serverHost: settings.SERVER_HOST,
    serverPort: settings.SERVER_PORT,
    databaseUrl: settings.DATABASE_URL,
    // A browser never sends a slash at the end.
    allowedOrigins: settings.ALLOWED_ORIGINS.split(',')
      .map((origin) => origin.trim().replace(/\/$/, ''))
      .filter((origin) => origin !== ''),
    trustedProxies: settings.TRUSTED_PROXIES,
    logLevel: settings.LOG_LEVEL,
  };
}

/**
 * Gives the settings of the project. The first call reads the .env file in the project's root.
 * A setting that the computer itself already has wins over the file.
 * @words environment, env, config
 */
export function getSettings(): Settings {
  if (!loadedSettings) {
    if (existsSync(ENV_FILE)) loadEnvFile(ENV_FILE);
    loadedSettings = readSettings(process.env);
  }
  return loadedSettings;
}

import { execSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { loadEnvFile } from 'node:process';
import { fileURLToPath } from 'node:url';
import { messages } from '@/messages';

const ENV_FILE = fileURLToPath(new URL('../../../.env', import.meta.url));

/**
 * Migrates the test database in TEST_DATABASE_URL and returns its URL.
 * @words setup, migrate, test
 */
export function openTestDatabase(check: (url: string) => void): Promise<{ url: string; stop: () => Promise<void> }> {
  if (existsSync(ENV_FILE)) loadEnvFile(ENV_FILE);
  const url = process.env.TEST_DATABASE_URL;
  if (!url) throw new Error(messages.database.noTestDatabase);
  check(url);
  execSync('npx prisma migrate deploy', { env: { ...process.env, DATABASE_URL: url }, stdio: 'pipe' });
  return Promise.resolve({ url, stop: () => Promise.resolve() });
}

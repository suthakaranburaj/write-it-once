import { execSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { loadEnvFile } from 'node:process';
import { fileURLToPath } from 'node:url';
import { DryMongoBinary, MongoMemoryReplSet } from 'mongodb-memory-server-core';
import { messages } from '@/messages';

// Windows scans a new program before its first start, which can take longer than the default 10 seconds.
const START_WAIT_MS = 60_000;
const ENV_FILE = fileURLToPath(new URL('../../../.env', import.meta.url));

/**
 * Brings the test database up to date and returns its URL. That is TEST_DATABASE_URL if it is set, otherwise a small
 * MongoDB that only runs during the tests.
 * @words setup, memory, test, download
 */
export async function openTestDatabase(
  check: (url: string) => void,
): Promise<{ url: string; stop: () => Promise<void> }> {
  if (existsSync(ENV_FILE)) loadEnvFile(ENV_FILE);
  const { url, stop } = process.env.TEST_DATABASE_URL
    ? { url: process.env.TEST_DATABASE_URL, stop: () => Promise.resolve() }
    : await startOwnServer();
  try {
    check(url);
    execSync('npx tsx scripts/update-database.ts', { env: { ...process.env, DATABASE_URL: url }, stdio: 'pipe' });
  } catch (error) {
    await stop();
    throw error;
  }
  return { url, stop };
}

async function startOwnServer() {
  const isThere = await DryMongoBinary.locateBinary(DryMongoBinary.getEnsuredOptions());
  if (!isThere) console.log(messages.database.downloadsTestDatabase);
  // Transactions need a replica set. A single member is enough.
  const server = await MongoMemoryReplSet.create({
    replSet: { count: 1 },
    instanceOpts: [{ launchTimeout: START_WAIT_MS }],
  });
  return {
    url: server.getUri('app_test'),
    stop: async () => {
      await server.stop();
    },
  };
}

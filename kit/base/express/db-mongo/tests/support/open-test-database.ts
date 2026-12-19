import { execSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { loadEnvFile } from 'node:process';
import { fileURLToPath } from 'node:url';
import { DryMongoBinary, MongoMemoryReplSet } from 'mongodb-memory-server-core';
import { messages } from '@/messages';

// Windows checks a new program before its first start, and that can take longer than the usual 10 seconds.
const START_WAIT_MS = 60_000;
const ENV_FILE = fileURLToPath(new URL('../../../.env', import.meta.url));

/**
 * Gives the address of the test database after it is up to date. It is the one in TEST_DATABASE_URL, or else a small
 * MongoDB that runs only during the tests.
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
  // Transactions need a replica set, and one member is enough for that.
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

// Makes the database for the tests beside the real one: npm run database:test -w server
import { getDatabaseClient, pingDatabase } from '@/database/connection';
import { Prisma } from '@/database/generated/client';
import { StartError } from '@/helpers/errors';
import { messages } from '@/messages';
import { getSettings } from '@/settings';
import { runScript } from './run-script';
import { writeSetting } from './write-setting';

async function createTestDatabase(): Promise<void> {
  const url = readAddress();
  const name = `${decodeURIComponent(url.pathname.slice(1))}_test`;
  if (!(await pingDatabase())) throw new StartError(messages.database.notReachable);

  const database = getDatabaseClient();
  const found = await database.$queryRaw<unknown[]>`SELECT 1 FROM pg_database WHERE datname = ${name}`;
  if (found.length === 0) {
    try {
      await database.$executeRaw`CREATE DATABASE ${Prisma.raw(`"${name.replaceAll('"', '""')}"`)}`;
    } catch {
      throw new StartError(messages.database.testDatabaseRefused(name));
    }
  }
  url.pathname = `/${encodeURIComponent(name)}`;
  writeSetting('TEST_DATABASE_URL', url.href);
  console.log(messages.database.testDatabaseReady(name));
}

/** The error of `new URL` would show the whole address, and the password is in it. */
function readAddress(): URL {
  const url = URL.parse(getSettings().databaseUrl);
  if (url?.host && url.pathname.length > 1) return url;
  throw new StartError(messages.server.wrongSettings(`DATABASE_URL (${messages.server.settings.DATABASE_URL})`));
}

await runScript(createTestDatabase);

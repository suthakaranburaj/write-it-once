import { withTimeout } from 'es-toolkit';
import { PING_WAIT_MS } from '@/constants/limits';
import { createAdapter } from '@/database/adapter';
import { PrismaClient } from '@/database/generated/client';
import { logger } from '@/helpers/logger';
import { messages } from '@/messages';
import { getSettings } from '@/settings';

let client: PrismaClient | undefined;

/**
 * Returns the server's single Prisma client, created on first use. Services use getDatabase from transaction.ts
 * instead.
 * @words prisma, client, connect
 */
export function getDatabaseClient(): PrismaClient {
  // "minimal" keeps the values of a failed query out of the log.
  client ??= new PrismaClient({ adapter: createAdapter(getSettings().databaseUrl), errorFormat: 'minimal' });
  return client;
}

/**
 * Opens the connection before the first request needs it. A lost connection is restored automatically.
 * @words database, open, start
 */
export async function connectDatabase(): Promise<void> {
  // Runs a query, because Prisma's $connect doesn't contact the database yet.
  await getDatabaseClient().$queryRaw`SELECT 1`;
}

/**
 * Closes all connections to the database.
 * @words database, stop, end
 */
export async function closeDatabase(): Promise<void> {
  await client?.$disconnect();
  client = undefined;
}

/**
 * Checks whether the database responds.
 * @words database, health, alive
 */
export async function pingDatabase(): Promise<boolean> {
  try {
    await withTimeout(connectDatabase, PING_WAIT_MS);
    return true;
  } catch (error) {
    logger.warn({ err: error }, messages.database.notReachable);
    return false;
  }
}

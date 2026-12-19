import { AsyncLocalStorage } from 'node:async_hooks';
import { DATABASE_WAIT_MS } from '@/constants/limits';
import { getDatabaseClient } from '@/database/connection';
import type { Prisma } from '@/database/generated/client';

const runningTransaction = new AsyncLocalStorage<Prisma.TransactionClient>();

/**
 * Gives the database for your own Prisma queries. Inside withTransaction it is the running transaction.
 * @words prisma, client, query
 */
export function getDatabase(): Prisma.TransactionClient {
  return runningTransaction.getStore() ?? getDatabaseClient();
}

/**
 * Saves several changes together, or none of them when one step fails. Every service that is called inside takes part
 * by itself, and so does another withTransaction.
 * @words atomic, together, rollback, commit
 */
export async function withTransaction<T>(work: () => Promise<T>): Promise<T> {
  if (runningTransaction.getStore()) return work();
  return getDatabaseClient().$transaction((transaction) => runningTransaction.run(transaction, work), {
    maxWait: DATABASE_WAIT_MS,
    timeout: DATABASE_WAIT_MS,
  });
}

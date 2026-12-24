import { getDatabaseClient } from '@/database/connection';
import { Prisma } from '@/database/generated/client';
import { getTable } from '@/database/models';

/**
 * Deletes every row of every table of the test database.
 * @words clean, reset, truncate
 */
export async function emptyDatabase(): Promise<void> {
  const database = getDatabaseClient();
  // Rows that belong to each other could only be deleted in the right order.
  await database.$executeRaw`PRAGMA foreign_keys = OFF`;
  try {
    for (const model of Object.values(Prisma.ModelName)) await database.$executeRaw`DELETE FROM ${getTable(model)}`;
  } finally {
    await database.$executeRaw`PRAGMA foreign_keys = ON`;
  }
}

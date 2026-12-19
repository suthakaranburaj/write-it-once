import { Prisma } from '@/database/generated/client';
import { getTable } from '@/database/models';
import { getDatabase } from '@/database/transaction';

/**
 * Deletes every row of every table of the test database.
 * @words clean, reset, truncate
 */
export async function emptyDatabase(): Promise<void> {
  const tables = Object.values(Prisma.ModelName).map(getTable);
  await getDatabase().$executeRaw`TRUNCATE TABLE ${Prisma.join(tables)} CASCADE`;
}

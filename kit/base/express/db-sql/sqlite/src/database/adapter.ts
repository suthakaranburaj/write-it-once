import { PrismaBetterSqlite3 } from '@prisma/adapter-better-sqlite3';
import { Mutex } from 'es-toolkit';
import { prepareDatabaseFile } from '@/database/database-file';

/**
 * Creates the Prisma driver adapter for SQLite.
 * @words prisma, sqlite, driver, file
 */
export function createAdapter(databaseUrl: string): PrismaBetterSqlite3 {
  return new OrderedSqlite({ url: prepareDatabaseFile(databaseUrl) });
}

/**
 * There is only one connection. Without a queue, one visitor's write could end up in another visitor's open transaction
 * and be rolled back with it.
 */
class OrderedSqlite extends PrismaBetterSqlite3 {
  override async connect() {
    const connection = await super.connect();
    // Not WAL: an idle server would then block every migration ("database is locked").
    await connection.executeScript('PRAGMA journal_mode = DELETE');

    const turn = new Mutex();
    const inTurn = async <T>(work: () => Promise<T>) => {
      await turn.acquire();
      try {
        return await work();
      } finally {
        turn.release();
      }
    };
    const queryRaw = connection.queryRaw.bind(connection);
    const executeRaw = connection.executeRaw.bind(connection);
    const startTransaction = connection.startTransaction.bind(connection);
    connection.queryRaw = (query) => inTurn(() => queryRaw(query));
    connection.executeRaw = (query) => inTurn(() => executeRaw(query));
    connection.startTransaction = async (isolationLevel) => {
      await turn.acquire();
      try {
        const transaction = await startTransaction(isolationLevel);
        for (const end of ['commit', 'rollback'] as const) {
          const finish = transaction[end].bind(transaction);
          transaction[end] = () =>
            finish().finally(() => {
              turn.release();
            });
        }
        return transaction;
      } catch (error) {
        turn.release();
        throw error;
      }
    };
    return connection;
  }
}

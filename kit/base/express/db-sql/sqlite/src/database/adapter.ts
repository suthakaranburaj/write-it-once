import { PrismaBetterSqlite3 } from '@prisma/adapter-better-sqlite3';
import { Mutex } from 'es-toolkit';
import { prepareDatabaseFile } from '@/database/database-file';

/**
 * Tells Prisma how to reach the SQLite file.
 * @words prisma, sqlite, driver, file
 */
export function createAdapter(databaseUrl: string): PrismaBetterSqlite3 {
  return new OrderedSqlite({ url: prepareDatabaseFile(databaseUrl) });
}

/**
 * There is only one connection. Without an order, the change of one visitor could get into the open transaction of
 * another one, and would be undone together with it.
 */
class OrderedSqlite extends PrismaBetterSqlite3 {
  override async connect() {
    const connection = await super.connect();
    // Not WAL: with it, a server that only waits would already stop every migration ("database is locked").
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

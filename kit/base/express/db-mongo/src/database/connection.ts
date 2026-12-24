import { withTimeout } from 'es-toolkit';
import mongoose from 'mongoose';
import { DATABASE_WAIT_MS, PING_WAIT_MS } from '@/constants/limits';
import { logger } from '@/helpers/logger';
import { messages } from '@/messages';
import { getSettings } from '@/settings';

/** The pause between attempts while the first connection fails. */
const DATABASE_RETRY_MS = 1000;

let nextTry: NodeJS.Timeout | undefined;

/**
 * Opens the connection to MongoDB. If that fails, it keeps trying in the background, so the server works as soon as the
 * database does. Mongoose itself restores a connection that is lost later.
 * @words database, mongoose, open, start
 */
export async function connectDatabase(): Promise<void> {
  clearTimeout(nextTry);
  mongoose.set({
    // Objects such as { $ne: null } from a request are treated as values, never as operators.
    sanitizeFilter: true,
    // Everything inside withTransaction joins the transaction automatically.
    transactionAsyncLocalStorage: true,
  });
  try {
    await mongoose.connect(getSettings().databaseUrl, { serverSelectionTimeoutMS: DATABASE_WAIT_MS });
  } catch (error) {
    nextTry = setTimeout(() => {
      connectDatabase().catch(() => {
        // The first attempt has already logged the reason.
      });
    }, DATABASE_RETRY_MS).unref();
    throw error;
  }
}

/**
 * Closes all connections to the database.
 * @words database, mongoose, stop, end
 */
export async function closeDatabase(): Promise<void> {
  clearTimeout(nextTry);
  await mongoose.disconnect();
}

/**
 * Checks whether the database responds.
 * @words database, health, alive
 */
export async function pingDatabase(): Promise<boolean> {
  try {
    await withTimeout(async () => {
      await mongoose.connection.db?.admin().ping();
    }, PING_WAIT_MS);
    return mongoose.connection.readyState === mongoose.ConnectionStates.connected;
  } catch (error) {
    logger.warn({ err: error }, messages.database.notReachable);
    return false;
  }
}

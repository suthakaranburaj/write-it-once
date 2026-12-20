import { withTimeout } from 'es-toolkit';
import mongoose from 'mongoose';
import { DATABASE_WAIT_MS, PING_WAIT_MS } from '@/constants/limits';
import { logger } from '@/helpers/logger';
import { messages } from '@/messages';
import { getSettings } from '@/settings';

/** The pause before the next try when the first connection fails. */
const DATABASE_RETRY_MS = 1000;

let nextTry: NodeJS.Timeout | undefined;

/**
 * Opens the connection to MongoDB. When it can't, it tries again in the background, so the server works as soon as the
 * database does. A connection that is lost later is opened again by Mongoose itself.
 * @words database, mongoose, open, start
 */
export async function connectDatabase(): Promise<void> {
  clearTimeout(nextTry);
  mongoose.set({
    // An object such as { $ne: null } from a request is only a value and never an operator.
    sanitizeFilter: true,
    // Everything inside withTransaction takes part in the transaction by itself.
    transactionAsyncLocalStorage: true,
  });
  try {
    await mongoose.connect(getSettings().databaseUrl, { serverSelectionTimeoutMS: DATABASE_WAIT_MS });
  } catch (error) {
    nextTry = setTimeout(() => {
      connectDatabase().catch(() => {
        // The first try wrote the reason into the log.
      });
    }, DATABASE_RETRY_MS).unref();
    throw error;
  }
}

/**
 * Closes every connection to the database.
 * @words database, mongoose, stop, end
 */
export async function closeDatabase(): Promise<void> {
  clearTimeout(nextTry);
  await mongoose.disconnect();
}

/**
 * Says whether the database answers.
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

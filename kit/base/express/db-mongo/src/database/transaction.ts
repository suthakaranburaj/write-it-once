import { AsyncLocalStorage } from 'node:async_hooks';
import mongoose, { mongo } from 'mongoose';
import { messages } from '@/messages';

// The driver has one text for a single change and another one for many.
const NO_REPLICA_SET = /replica set|retryable writes/;
const isInside = new AsyncLocalStorage<true>();

/**
 * Saves several changes together, or none of them when one step fails. Every service that is called inside takes part
 * by itself, and so does another withTransaction. Do one step after the other, not with Promise.all. MongoDB runs the
 * work again when somebody else changes the same document at the same moment.
 * @words atomic, together, rollback, commit
 */
export async function withTransaction<T>(work: () => Promise<T>): Promise<T> {
  if (isInside.getStore()) return work();
  try {
    return await mongoose.connection.transaction(() => isInside.run(true, work));
  } catch (error) {
    if (error instanceof mongo.MongoServerError && NO_REPLICA_SET.test(error.message)) {
      throw new Error(messages.database.needsReplicaSet, { cause: error });
    }
    throw error;
  }
}

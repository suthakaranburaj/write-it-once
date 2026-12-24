import { AsyncLocalStorage } from 'node:async_hooks';
import mongoose, { mongo } from 'mongoose';
import { messages } from '@/messages';

// The driver words this differently for single and multiple writes.
const NO_REPLICA_SET = /replica set|retryable writes/;
const isInside = new AsyncLocalStorage<true>();

/**
 * Saves several changes together, or none of them if one step fails. Every service called inside joins the transaction
 * automatically, and so does a nested withTransaction. Run the steps one after another, not with Promise.all. MongoDB
 * repeats the work if someone else changes the same document at the same time.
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

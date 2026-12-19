import mongoose from 'mongoose';
import { connectDatabase } from '@/database/connection';

/**
 * Deletes every document of every collection of the test database, but not the list of finished changes.
 * @words clean, reset, truncate
 */
export async function emptyDatabase(): Promise<void> {
  await connectDatabase();
  const collections = (await mongoose.connection.db?.collections()) ?? [];
  for (const collection of collections) {
    if (collection.collectionName !== 'database_changes') await collection.deleteMany({});
  }
}

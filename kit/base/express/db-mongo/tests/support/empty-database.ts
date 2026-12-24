import mongoose from 'mongoose';
import { connectDatabase } from '@/database/connection';

/**
 * Deletes every document of the test database except the record of completed data changes.
 * @words clean, reset, truncate
 */
export async function emptyDatabase(): Promise<void> {
  await connectDatabase();
  const collections = (await mongoose.connection.db?.collections()) ?? [];
  for (const collection of collections) {
    if (collection.collectionName !== 'database_changes') await collection.deleteMany({});
  }
}

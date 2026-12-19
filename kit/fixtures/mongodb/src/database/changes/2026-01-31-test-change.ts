import mongoose from 'mongoose';

/** Only for testing the kit: shows that update-database found and ran this file. */
export async function change(): Promise<void> {
  await mongoose.connection.collection<{ _id: string }>('test_changes').insertOne({ _id: 'was here' });
}

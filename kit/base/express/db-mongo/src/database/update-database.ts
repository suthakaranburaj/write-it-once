import { readdir } from 'node:fs/promises';
import mongoose, { mongo } from 'mongoose';
import { connectDatabase } from '@/database/connection';
import { StartError } from '@/helpers/errors';
import { logger } from '@/helpers/logger';
import { messages } from '@/messages';

type Change = { name: string; run: () => Promise<void> };

const NOT_ALLOWED = 13;
const CHANGES_FOLDER = new URL('./changes/', import.meta.url);

/**
 * Brings the database up to date: the collections with their shape rules, then the changes of old data that were not
 * made yet, then the indexes. Gives the names of the changes. Only models that are imported are known.
 * @words migrate, migration, schema, index, collection
 */
export async function updateDatabase(): Promise<string[]> {
  await connectDatabase();
  const models = Object.values(mongoose.models);
  for (const model of models) {
    await model.createCollection();
    const shape = model.schema.toJSONSchema({ useBsonType: true }) as { required: string[] };
    const validator = { $jsonSchema: { ...shape, required: [...shape.required, 'createdAt', 'updatedAt'] } };
    await mongoose.connection.db
      ?.command({ collMod: model.collection.collectionName, validator })
      .catch((error: unknown) => {
        const isRefused = error instanceof mongo.MongoServerError && error.code === NOT_ALLOWED;
        throw isRefused ? new StartError(messages.database.needsAdminRole) : error;
      });
  }
  const names = await runChanges(await findChanges());
  for (const model of models) {
    const removed = await model.syncIndexes();
    for (const name of removed) logger.info(messages.database.indexRemoved(model.collection.collectionName, name));
  }
  return names;
}

/**
 * Runs each change once and remembers it in the collection database_changes. A change that fails runs again next time.
 * @words migrate, migration, old, data
 */
export async function runChanges(changes: Change[]): Promise<string[]> {
  await connectDatabase();
  const finished = mongoose.connection.collection<{ _id: string; doneAt: Date }>('database_changes');
  const names: string[] = [];
  for (const { name, run } of changes) {
    if (await finished.findOne({ _id: name })) continue;
    await run();
    await finished.insertOne({ _id: name, doneAt: new Date() });
    logger.info(messages.database.changeDone(name));
    names.push(name);
  }
  return names;
}

async function findChanges(): Promise<Change[]> {
  const files = (await readdir(CHANGES_FOLDER)).filter((file) => file.endsWith('.ts')).sort();
  return files.map((file) => ({
    name: file.replace(/\.ts$/, ''),
    run: async () => {
      const { href } = new URL(file, CHANGES_FOLDER);
      const { change } = (await import(/* @vite-ignore */ href)) as { change: () => Promise<void> };
      await change();
    },
  }));
}

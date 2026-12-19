import mongoose, { mongo } from 'mongoose';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { connectDatabase } from '@/database/connection';
import { requestKeys } from '@/database/request-keys';
import { withTransaction } from '@/database/transaction';
import { runChanges, updateDatabase } from '@/database/update-database';
import { StartError } from '@/helpers/errors';
import { newId } from '@/helpers/ids';
import type { Filters } from '@/helpers/input';
import { logger } from '@/helpers/logger';
import { messages } from '@/messages';
import { NoteModel } from '@/modules/notes/notes.model';
import { notesService } from '@/modules/notes/notes.service';
import { createTestApp } from '@tests/support/create-test-app';
import { createTestNote } from '@tests/support/create-test-note';

const sort = { field: 'createdAt', direction: 'desc' } as const;

afterEach(() => {
  vi.restoreAllMocks();
});

describe('an operator from a request', () => {
  it('never gets into a filter', async () => {
    await createTestNote();
    const filters = { title: { $ne: null } } as unknown as Filters;
    await expect(notesService.list({ limit: 20, sort, filters })).rejects.toMatchObject({ statusCode: 422 });
    await expect(notesService.exists(filters)).rejects.toMatchObject({ statusCode: 422 });
  });

  it('is only a value for Mongoose too, when somebody forgets to check it', async () => {
    const { id } = await createTestNote();
    const title = { $ne: null } as unknown as string;
    await expect(NoteModel.findOne({ title })).rejects.toThrow(/Cast to string failed/);
    await expect(notesService.update(id, { title })).rejects.toThrow(/Cast to string failed/i);
  });
});

it('refuses a document with the wrong shape in the database itself', async () => {
  const { collection } = NoteModel;
  const now = new Date();
  const note = { _id: newId(), title: 'a', body: null, isPinned: false, createdAt: now, updatedAt: now };
  await expect(collection.insertOne({ ...note, title: 5 } as never)).rejects.toThrow(/validation/);
  await expect(collection.insertOne({ _id: newId(), body: 'no title' } as never)).rejects.toThrow(/validation/);
  await collection.insertOne(note as never);
  expect(await notesService.find(note._id)).toMatchObject({ title: 'a' });
});

it('refuses a field that the model does not have', async () => {
  const wrong = { title: 'a', isDone: true };
  await expect(notesService.create(wrong)).rejects.toThrow(/isDone/);
  await expect(NoteModel.find({ isDone: true } as never)).rejects.toThrow(/isDone/);
});

it('sends id and never _id or __v', async () => {
  const app = createTestApp();
  const saved = await app.post('/notes').send({ title: 'a' });
  const { id } = (saved.body as { data: { id: string } }).data;
  const answers = [saved, await app.get('/notes'), await app.get(`/notes/${id}`)];
  for (const answer of answers) {
    expect(answer.text).toContain(`"id":"${id}"`);
    expect(answer.text).not.toMatch(/"_id"|__v/);
  }
  expect(Object.keys((await notesService.find(id)) ?? {})).not.toContain('_id');
});

it('runs each change of old data once', async () => {
  const run = vi.fn(() => Promise.resolve());
  const changes = [{ name: `test-${newId()}`, run }];
  expect(await runChanges(changes)).toEqual([changes[0]?.name]);
  expect(await runChanges(changes)).toEqual([]);
  expect(run).toHaveBeenCalledOnce();
});

it('runs a change again that failed', async () => {
  const run = vi.fn(() => Promise.resolve()).mockRejectedValueOnce(new Error('stop'));
  const changes = [{ name: `test-${newId()}`, run }];
  await expect(runChanges(changes)).rejects.toThrow('stop');
  expect(await runChanges(changes)).toHaveLength(1);
});

it('two transactions that change the same note at the same moment both succeed', async () => {
  const { id } = await createTestNote();
  const change = (body: string) =>
    withTransaction(async () => {
      await notesService.find(id);
      return notesService.update(id, { body });
    });
  const changed = await Promise.all(['a', 'b', 'c'].map(change));
  expect(changed.map(({ body }) => body)).toEqual(['a', 'b', 'c']);
});

it.each([
  'Transaction numbers are only allowed on a replica set member or mongos',
  'This MongoDB deployment does not support retryable writes. Please add retryWrites=false to your connection string.',
])('explains that transactions need a replica set: %s', async (message) => {
  await connectDatabase();
  vi.spyOn(mongoose.connection, 'transaction').mockRejectedValue(new mongo.MongoServerError({ message, code: 20 }));
  await expect(withTransaction(() => createTestNote())).rejects.toThrow(messages.database.needsReplicaSet);
});

describe('the update', () => {
  it('names an index that it takes away, because no model has it', async () => {
    const writeLine = vi.spyOn(logger, 'info').mockReturnValue();
    await NoteModel.collection.createIndex({ body: 1 });
    await updateDatabase();
    expect(writeLine).toHaveBeenCalledExactlyOnceWith(messages.database.indexRemoved('notes', 'body_1'));
  });

  it('says which role is missing when the user of the database may not change the shape rules', async () => {
    await connectDatabase();
    const refused = new mongo.MongoServerError({ message: 'not authorized on notes', code: 13 });
    vi.spyOn(mongoose.connection.db as mongo.Db, 'command').mockRejectedValue(refused);
    await expect(updateDatabase()).rejects.toThrow(new StartError(messages.database.needsAdminRole));
  });
});

it('the database deletes old request keys by itself', async () => {
  await requestKeys.deleteExpired(new Date());
  const indexes = await mongoose.connection.collection('request_keys').indexes();
  expect(indexes).toContainEqual(expect.objectContaining({ key: { expiresAt: 1 }, expireAfterSeconds: 0 }));
});

import mongoose from 'mongoose';
import { expect, it } from 'vitest';

it('update-database ran the file in changes/, and wrote down that it is done', async () => {
  const done = await mongoose.connection.collection<{ _id: string }>('database_changes').find().toArray();
  expect(done.map(({ _id }) => _id)).toContain('2026-01-31-test-change');
});

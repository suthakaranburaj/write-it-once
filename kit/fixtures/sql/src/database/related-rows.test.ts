import { expect, it } from 'vitest';
import { createBaseService } from '@/database/base-service';
import { getDatabase } from '@/database/transaction';
import { newId } from '@/helpers/ids';
import { messages } from '@/messages';
import { emptyDatabase } from '@tests/support/empty-database';

it('the test database can be emptied when rows belong to each other, and the rule works again after it', async () => {
  const { testThing } = getDatabase();
  const owner = await testThing.create({ data: { id: newId(), name: 'owner' } });
  await testThing.create({ data: { id: newId(), name: 'thing', ownerId: owner.id } });
  await emptyDatabase();
  expect(await testThing.count()).toBe(0);
  await expect(testThing.create({ data: { id: newId(), name: 'lost', ownerId: newId() } })).rejects.toThrow();
});

it('a row that points to nothing and a row that is still used give 409', async () => {
  const things = createBaseService<{ id: string }, { name: string; ownerId?: string }, { ownerId: string }>({
    model: 'TestThing',
    messages: { notFound: 'no thing', alreadyExists: 'thing exists' },
  });
  const linked = expect.objectContaining({ statusCode: 409, message: messages.common.linkedRecord }) as Error;
  const owner = await things.create({ name: 'owner' });
  await things.create({ name: 'thing', ownerId: owner.id });
  await expect(things.create({ name: 'lost', ownerId: newId() })).rejects.toThrow(linked);
  await expect(things.update(owner.id, { ownerId: newId() })).rejects.toThrow(linked);
  await expect(things.delete(owner.id)).rejects.toThrow(linked);
});

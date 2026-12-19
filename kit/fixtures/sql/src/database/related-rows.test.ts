import { expect, it } from 'vitest';
import { getDatabase } from '@/database/transaction';
import { newId } from '@/helpers/ids';
import { emptyDatabase } from '@tests/support/empty-database';

it('the test database can be emptied when rows belong to each other, and the rule works again after it', async () => {
  const { testThing } = getDatabase();
  const owner = await testThing.create({ data: { id: newId(), name: 'owner' } });
  await testThing.create({ data: { id: newId(), name: 'thing', ownerId: owner.id } });
  await emptyDatabase();
  expect(await testThing.count()).toBe(0);
  await expect(testThing.create({ data: { id: newId(), name: 'lost', ownerId: newId() } })).rejects.toThrow();
});

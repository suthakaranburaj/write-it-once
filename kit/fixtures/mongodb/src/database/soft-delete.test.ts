import { beforeAll, expect, it } from 'vitest';
import { createBaseService } from '@/database/base-service';
import { getTotalsByDay } from '@/database/day-totals';
import { ThingModel } from '@/database/test-things.model';
import { updateDatabase } from '@/database/update-database';

type Thing = { id: string; name: string; amount: number; createdAt: Date; updatedAt: Date; deletedAt: Date | null };
type ThingCreate = { name: string; amount?: number; createdAt?: Date };

const texts = { notFound: 'no thing', alreadyExists: 'thing exists' };
const things = createBaseService<Thing, ThingCreate, Partial<ThingCreate>>({
  model: ThingModel,
  messages: texts,
  canRestore: true,
});
const listNames = async () =>
  (await things.list({ limit: 20, sort: { field: 'name', direction: 'asc' } })).items.map((thing) => thing.name);

beforeAll(updateDatabase);

it('a soft-deleted row is missing everywhere, and restore brings it back', async () => {
  const { id } = await things.create({ name: 'a' });
  await things.create({ name: 'b' });
  await things.softDelete(id);
  expect(await things.find(id)).toBeNull();
  expect(await listNames()).toEqual(['b']);
  expect(await things.count()).toBe(1);
  expect(await things.exists({ name: 'a' })).toBe(false);
  await expect(things.update(id, { name: 'c' })).rejects.toThrow(texts.notFound);
  await expect(things.softDelete(id)).rejects.toThrow(texts.notFound);

  expect(await things.restore(id)).toMatchObject({ id, name: 'a', deletedAt: null });
  expect(await listNames()).toEqual(['a', 'b']);
  await expect(things.restore(id)).rejects.toThrow(texts.notFound);
});

it('a unique name can be used again while its row is deleted', async () => {
  const { id } = await things.create({ name: 'a' });
  await expect(things.create({ name: 'a' })).rejects.toThrow(texts.alreadyExists);
  await things.softDelete(id);
  const second = await things.upsert({ match: { name: 'a' }, create: { name: 'a' }, update: { amount: 5 } });
  expect(second.id).not.toBe(id);
  await expect(things.restore(id)).rejects.toThrow(texts.alreadyExists);
});

it('adds up a field for each day', async () => {
  const createdAt = new Date('2026-01-31T10:00:00Z');
  for (const amount of [5, 7]) await things.create({ name: String(amount), amount, createdAt });
  const range = { from: new Date('2026-01-31T00:00:00Z'), to: new Date('2026-02-02T00:00:00Z'), timeZone: 'UTC' };
  expect(await getTotalsByDay({ model: ThingModel, dateField: 'createdAt', valueField: 'amount', ...range })).toEqual([
    { day: '2026-01-31', total: 12 },
    { day: '2026-02-01', total: 0 },
  ]);
});

import { expect, it } from 'vitest';
import { createBaseService } from '@/database/base-service';
import { getTotalsByDay } from '@/database/day-totals';
import { messages } from '@/messages';

type Thing = { id: string; name: string; status: 'open' | 'done'; seenAt: Date | null };

const things = createBaseService<Thing, { name: string; seenAt?: Date }, object>({
  model: 'TestThing',
  messages: { notFound: 'no thing', alreadyExists: 'thing exists' },
});

it('counts for each day in the time zone, also when the column was made without one', async () => {
  await things.create({ name: 'a', seenAt: new Date('2026-01-31T20:00:00Z') });
  const range = { from: new Date('2026-01-30T18:30:00Z'), to: new Date('2026-02-01T18:30:00Z') };
  const options = { model: 'TestThing', dateField: 'seenAt', ...range, timeZone: 'Asia/Kolkata' } as const;
  expect(await getTotalsByDay(options)).toEqual([
    { day: '2026-01-31', total: 0 },
    { day: '2026-02-01', total: 1 },
  ]);
});

it('refuses to sort by an enum on the first page already', async () => {
  const sort = { field: 'status', direction: 'asc' } as const;
  await expect(things.list({ limit: 1, sort })).rejects.toThrow(messages.database.sortByEnum('status'));
});

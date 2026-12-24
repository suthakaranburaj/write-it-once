import { expect, it } from 'vitest';
import { groupByDate } from '@/helpers/group-by-date';

const now = new Date('2026-12-19T13:05:00Z');
const group = (dates: string[]) => groupByDate(dates, (date) => date, now);

it('groups items under Today, Yesterday and the date, in their original order', () => {
  expect(
    group(['2026-12-19T12:00:00Z', '2026-12-18T19:00:00Z', '2026-12-18T10:00:00Z', '2026-12-17T10:00:00Z']),
  ).toEqual([
    { title: 'Today', items: ['2026-12-19T12:00:00Z', '2026-12-18T19:00:00Z'] },
    { title: 'Yesterday', items: ['2026-12-18T10:00:00Z'] },
    { title: '17 Dec 2026', items: ['2026-12-17T10:00:00Z'] },
  ]);
  expect(group([])).toEqual([]);
});

it('18:30 in London belongs to the next day in India', () => {
  expect(group(['2026-12-18T18:30:00Z', '2026-12-18T18:29:59Z']).map(({ title }) => title)).toEqual([
    'Today',
    'Yesterday',
  ]);
});

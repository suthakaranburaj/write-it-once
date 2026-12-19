import { expect, it } from 'vitest';
import { TIME_ZONE } from '@/constants/region';
import { addDuration, getDateRange, isExpired, toIsoDate } from '@/helpers/time';
import cases from '@tests/cases/time.json';
import { runSharedCases } from '@tests/support/run-shared-cases';

runSharedCases(cases, { toIsoDate, isExpired, addDuration, getDateRange });

it('uses the time zone of the project and the time now when nothing else is given', () => {
  const now = new Date();
  expect(toIsoDate(now)).toBe(toIsoDate(now, TIME_ZONE));
  expect(isExpired(addDuration(now, { days: -1 }))).toBe(true);
  const { from, to } = getDateRange('today');
  expect(from <= now && now < to).toBe(true);
});

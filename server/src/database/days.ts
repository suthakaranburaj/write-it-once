import type { Filters } from '@/helpers/input';
import { addDuration, toIsoDate } from '@/helpers/time';

export type DayTotal = { day: string; total: number };
export type DayOptions<TModel> = {
  model: TModel;
  dateField: string;
  from: Date;
  to: Date;
  valueField?: string;
  timeZone?: string;
  filters?: Filters;
};

/**
 * Returns one entry per day of a range, with 0 for days without data. `to` is exclusive.
 * @words calendar, chart, empty, zero
 */
export function fillDays(totals: DayTotal[], range: { from: Date; to: Date; timeZone?: string }): DayTotal[] {
  const { from, to, timeZone } = range;
  if (from >= to) return [];
  const found = new Map(totals.map(({ day, total }) => [day, total]));
  const lastDay = toIsoDate(new Date(to.getTime() - 1), timeZone);
  const days: DayTotal[] = [];
  let day = toIsoDate(from, timeZone);
  while (day <= lastDay) {
    days.push({ day, total: found.get(day) ?? 0 });
    day = toIsoDate(addDuration(new Date(day), { days: 1 }), 'UTC');
  }
  return days;
}

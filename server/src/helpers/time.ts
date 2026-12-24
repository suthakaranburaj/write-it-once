import { TIME_ZONE } from '@/constants/region';

const MINUTE_MS = 60_000;
const HOUR_MS = 60 * MINUTE_MS;
const DAY_MS = 24 * HOUR_MS;
const DAYS_IN_WEEK = 7;

/**
 * Gives the day of a moment in a time zone, such as 2026-02-01.
 * @words date, day, format, zone
 */
export function toIsoDate(date: Date, timeZone = TIME_ZONE): string {
  return readLocalTime(date, timeZone).toISOString().slice(0, '2026-01-31'.length);
}

/**
 * Says whether a time has come. null never ends.
 * @words deadline, over, past, valid
 */
export function isExpired(expiresAt: Date | null, now = new Date()): boolean {
  return expiresAt !== null && expiresAt <= now;
}

/**
 * Adds days, hours and minutes to a moment. A day always has 24 hours here.
 * @words plus, later, deadline, minus
 */
export function addDuration(date: Date, duration: { days?: number; hours?: number; minutes?: number }): Date {
  const { days = 0, hours = 0, minutes = 0 } = duration;
  return new Date(date.getTime() + days * DAY_MS + hours * HOUR_MS + minutes * MINUTE_MS);
}

/**
 * Gives the start and the end of today, this week (from Monday) or this month in a time zone.
 * The end is not part of the range: use from <= time and time < to.
 * @words period, filter, report, between
 */
export function getDateRange(
  name: 'today' | 'this_week' | 'this_month',
  { timeZone = TIME_ZONE, now = new Date() }: { timeZone?: string; now?: Date } = {},
): { from: Date; to: Date } {
  const local = readLocalTime(now, timeZone);
  const [year, month, day] = [local.getUTCFullYear(), local.getUTCMonth(), local.getUTCDate()];
  const toDate = (monthOfYear: number, dayOfMonth: number) => {
    return startOfDay(Date.UTC(year, monthOfYear, dayOfMonth), timeZone);
  };
  if (name === 'this_month') return { from: toDate(month, 1), to: toDate(month + 1, 1) };
  if (name === 'today') return { from: toDate(month, day), to: toDate(month, day + 1) };
  const monday = day - ((local.getUTCDay() + DAYS_IN_WEEK - 1) % DAYS_IN_WEEK);
  return { from: toDate(month, monday), to: toDate(month, monday + DAYS_IN_WEEK) };
}

/** Gives a Date whose UTC parts are what a clock in the time zone shows. */
function readLocalTime(date: Date, timeZone: string): Date {
  const parts = new Intl.DateTimeFormat('en', {
    timeZone,
    hourCycle: 'h23',
    year: 'numeric',
    month: 'numeric',
    day: 'numeric',
    hour: 'numeric',
    minute: 'numeric',
    second: 'numeric',
  }).formatToParts(date);
  const read = (type: Intl.DateTimeFormatPartTypes) => Number(parts.find((part) => part.type === type)?.value);
  return new Date(Date.UTC(read('year'), read('month') - 1, read('day'), read('hour'), read('minute'), read('second')));
}

/** Gives the moment at which a day starts in the time zone. `day` is midnight of that day in UTC. */
function startOfDay(day: number, timeZone: string): Date {
  const getOffset = (time: number) => readLocalTime(new Date(time), timeZone).getTime() - time;
  const guess = day - getOffset(day);
  // The second look is for days on which the clocks change.
  const start = day - getOffset(guess);
  // When they change at midnight, 0 o'clock doesn't exist, and the second look can end up in the day before.
  return new Date(start + getOffset(start) < day ? guess : start);
}

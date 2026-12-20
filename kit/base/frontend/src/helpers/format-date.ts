import { DAY_MS, HOUR_MS, MINUTE_MS, SECOND_MS } from '@/constants/durations';
import { LOCALE, TIME_ZONE } from '@/constants/region';
import { messages } from '@/messages/messages';

/** A moment as the server sends it, or null when there is none. */
export type DateValue = Date | string | null;

const dateFormat = new Intl.DateTimeFormat(LOCALE, { dateStyle: 'medium', timeZone: TIME_ZONE });
const dateTimeFormat = new Intl.DateTimeFormat(LOCALE, {
  dateStyle: 'medium',
  timeStyle: 'short',
  timeZone: TIME_ZONE,
});
// Canada writes 2026-12-19, and this form can be read again.
const dayFormat = new Intl.DateTimeFormat('en-CA', { dateStyle: 'short', timeZone: TIME_ZONE });
const agoFormat = new Intl.RelativeTimeFormat(LOCALE);
const agoWordsFormat = new Intl.RelativeTimeFormat(LOCALE, { numeric: 'auto' });

const DAYS_IN = { week: 7, month: 30, year: 365 };
const DURATION_UNITS = [
  { name: messages.values.day, ms: DAY_MS },
  { name: messages.values.hour, ms: HOUR_MS },
  { name: messages.values.minute, ms: MINUTE_MS },
  { name: messages.values.second, ms: SECOND_MS },
];

/**
 * Shows a day: 19 Dec 2026. A missing or broken date gives an empty text.
 * @words day, calendar, show
 */
export function formatDate(date: DateValue): string {
  return formatWith(dateFormat, date);
}

/**
 * Shows a day with its time: 19 Dec 2026, 6:35 pm.
 * @words clock, hour, show, timestamp
 */
export function formatDateTime(date: DateValue): string {
  return formatWith(dateTimeFormat, date);
}

/**
 * Shows two days with each part once: 19–21 Dec 2026.
 * @words from, until, period, between
 */
export function formatDateRange(from: DateValue, to: DateValue): string {
  const [start, end] = [readDate(from), readDate(to)];
  if (!start || !end) return '';
  return start < end ? dateFormat.formatRange(start, end) : dateFormat.formatRange(end, start);
}

/**
 * Says how long ago something was, or when it comes: 3 hours ago, yesterday, in 2 weeks.
 * @words relative, since, ago, recent
 */
export function formatTimeAgo(date: DateValue, now = new Date()): string {
  const moment = readDate(date);
  if (!moment) return '';
  const ms = moment.getTime() - now.getTime();
  const distance = Math.abs(ms);
  if (distance < MINUTE_MS) return agoWordsFormat.format(0, 'second');
  if (distance < HOUR_MS) return agoFormat.format(Math.trunc(ms / MINUTE_MS), 'minute');
  if (distance < DAY_MS) return agoFormat.format(Math.trunc(ms / HOUR_MS), 'hour');
  // "Yesterday" is the day before in the calendar, not 24 hours ago.
  return formatDaysAgo(getDayNumber(moment) - getDayNumber(now));
}

function formatDaysAgo(days: number): string {
  const distance = Math.abs(days);
  if (distance < DAYS_IN.week) return agoWordsFormat.format(days, 'day');
  if (distance < DAYS_IN.month) return agoFormat.format(Math.trunc(days / DAYS_IN.week), 'week');
  if (distance < DAYS_IN.year) return agoFormat.format(Math.trunc(days / DAYS_IN.month), 'month');
  return agoFormat.format(Math.trunc(days / DAYS_IN.year), 'year');
}

/**
 * Shows how long something takes, with its two biggest units: 1 h 2 min.
 * @words length, minutes, time, long
 */
export function formatDuration(ms: number): string {
  let rest = Math.round(ms / SECOND_MS) * SECOND_MS;
  const counts = DURATION_UNITS.map((unit) => {
    const count = Math.floor(rest / unit.ms);
    rest -= count * unit.ms;
    return { count, text: `${count} ${unit.name}` };
  });
  const first = counts.findIndex(({ count }) => count > 0);
  if (first === -1) return `0 ${messages.values.second}`;
  const biggest = counts.slice(first, first + 2).filter(({ count }) => count > 0);
  return biggest.map(({ text }) => text).join(' ');
}

/**
 * Counts the days in the time zone of the project, so that two moments can be compared by their day.
 * @words day, compare, difference, between
 */
export function getDayNumber(date: Date): number {
  return Date.parse(dayFormat.format(date)) / DAY_MS;
}

/**
 * Makes a Date from what the server or a form gives. A missing or broken date gives null.
 * @words parse, iso, convert, valid
 */
export function readDate(date: DateValue): Date | null {
  if (date === null) return null;
  // A day without a time, such as from <input type="date">, starts in London. Its noon is the same day nearly everywhere.
  const isOnlyDay = typeof date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(date);
  const moment = new Date(isOnlyDay ? `${date}T12:00:00Z` : date);
  return Number.isNaN(moment.getTime()) ? null : moment;
}

function formatWith(format: Intl.DateTimeFormat, date: DateValue): string {
  const moment = readDate(date);
  return moment ? format.format(moment) : '';
}

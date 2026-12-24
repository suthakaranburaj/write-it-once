import { describe, expect, it } from 'vitest';
import {
  formatDate,
  formatDateRange,
  formatDateTime,
  formatDuration,
  formatTimeAgo,
  getDayNumber,
} from '@/helpers/format-date';

const MOMENT = '2026-12-19T13:05:00Z';

it('shows a date and a time as people in India write them', () => {
  expect(formatDate(MOMENT)).toBe('19 Dec 2026');
  expect(formatDate(new Date(MOMENT))).toBe('19 Dec 2026');
  expect(formatDateTime(MOMENT)).toBe('19 Dec 2026, 6:35 pm');
  // After midnight in India, while it is still the day before in London.
  expect(formatDate('2026-12-19T18:30:00Z')).toBe('20 Dec 2026');
  // What <input type="date"> gives has no time and means this day everywhere.
  expect(formatDate('2026-12-19')).toBe('19 Dec 2026');
});

it.each([null, '', 'tomorrow', new Date('x')])('gives an empty text for %o', (date) => {
  expect([formatDate(date), formatDateTime(date), formatTimeAgo(date)]).toEqual(['', '', '']);
  expect([formatDateRange(date, MOMENT), formatDateRange(MOMENT, date)]).toEqual(['', '']);
});

it.each([
  ['2026-12-19T13:05:00Z', 'now'],
  ['2026-12-19T13:04:01Z', 'now'],
  ['2026-12-19T13:05:20Z', 'now'],
  ['2026-12-19T13:00:00Z', '5 minutes ago'],
  ['2026-12-19T10:05:00Z', '3 hours ago'],
  ['2026-12-18T13:05:00Z', 'yesterday'],
  // 37 hours, but the night before last in India.
  ['2026-12-17T18:00:00Z', '2 days ago'],
  ['2026-12-12T13:05:00Z', '1 week ago'],
  ['2026-12-05T13:05:00Z', '2 weeks ago'],
  ['2026-11-01T13:05:00Z', '1 month ago'],
  ['2024-11-01T13:05:00Z', '2 years ago'],
  ['2026-12-19T16:05:00Z', 'in 3 hours'],
  ['2026-12-20T14:05:00Z', 'tomorrow'],
])('%s is %s', (date, text) => {
  expect(formatTimeAgo(date, new Date(MOMENT))).toBe(text);
});

it('shows a range with each part once', () => {
  expect(formatDateRange(MOMENT, '2026-12-21T13:05:00Z')).toBe('19–21 Dec 2026');
  expect(formatDateRange(MOMENT, '2026-12-19T16:00:00Z')).toBe('19 Dec 2026');
  expect(formatDateRange('2026-12-21T13:05:00Z', MOMENT)).toBe('19–21 Dec 2026');
});

describe('formatDuration', () => {
  it.each([
    [0, '0 s'],
    [45_000, '45 s'],
    [59_999, '1 min'],
    [90_000, '1 min 30 s'],
    [3_600_000, '1 h'],
    [3_630_000, '1 h'],
    [3_750_000, '1 h 2 min'],
    [93_600_000, '1 d 2 h'],
  ])('%i ms are %s', (ms, text) => {
    expect(formatDuration(ms)).toBe(text);
  });
});

it('getDayNumber counts days in the time zone of the project', () => {
  expect(getDayNumber(new Date('2026-12-19T18:30:00Z')) - getDayNumber(new Date('2026-12-19T18:29:59Z'))).toBe(1);
});

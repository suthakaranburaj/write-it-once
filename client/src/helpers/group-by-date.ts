import { groupBy } from 'es-toolkit';
import { type DateValue, formatDate, getDayNumber, readDate } from '@/helpers/format-date';
import { messages } from '@/messages/messages';

/**
 * Groups the items of a list under Today, Yesterday or their date. The order of the items is kept.
 * @words today, yesterday, section, history, day
 */
export function groupByDate<T>(items: T[], getDate: (item: T) => DateValue, now = new Date()) {
  const today = getDayNumber(now);
  const getTitle = (item: T): string => {
    const date = readDate(getDate(item));
    const daysAgo = date && today - getDayNumber(date);
    if (daysAgo === 0) return messages.values.today;
    return daysAgo === 1 ? messages.values.yesterday : formatDate(date);
  };
  return Object.entries(groupBy(items, getTitle)).map(([title, group]) => ({ title, items: group }));
}

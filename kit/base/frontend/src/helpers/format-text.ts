import { LOCALE } from '@/constants/region';
import { formatNumber } from '@/helpers/format-number';
import { messages } from '@/messages/messages';

const listFormat = new Intl.ListFormat(LOCALE);
// Keeps combined characters together, such as the parts of a Tamil letter or an emoji.
const letters = new Intl.Segmenter(LOCALE);

/**
 * Joins words the way a sentence does: A, B and C.
 * @words join, and, comma, names
 */
export function formatList(items: string[]): string {
  return listFormat.format(items);
}

/**
 * Returns the initials of the first and last name, as a stand-in for a missing picture.
 * @words avatar, name, letters, profile
 */
export function getInitials(name: string): string {
  const words = name.split(/\s+/).filter(Boolean);
  const initials = [words[0], words.length > 1 ? words.at(-1) : ''].map(getFirstLetter).join('');
  return initials.toLocaleUpperCase(LOCALE) || messages.values.unknownName;
}

function getFirstLetter(word = ''): string {
  const [first] = letters.segment(word);
  return first?.segment ?? '';
}

/**
 * Formats a count with the right noun form: 1 note, 2 notes. Pass the plural if it isn't formed with an s.
 * @words count, plural, many, items
 */
export function pluralize(count: number, one: string, many = `${one}s`): string {
  return `${formatNumber(count)} ${count === 1 ? one : many}`;
}

/**
 * Shortens text without splitting a character or an emoji. The ellipsis counts as one character.
 * @words shorten, cut, preview
 */
export function truncate(text: string, maxLength: number): string {
  if (text.length <= maxLength) return text;
  if (maxLength < 1) return '';
  const all = Array.from(letters.segment(text), ({ segment }) => segment);
  if (all.length <= maxLength) return text;
  const short = all.slice(0, maxLength - 1).join('');
  return `${short.trimEnd()}…`;
}

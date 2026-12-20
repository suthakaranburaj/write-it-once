import { LOCALE } from '@/constants/region';
import { formatNumber } from '@/helpers/format-number';
import { messages } from '@/messages/messages';

const listFormat = new Intl.ListFormat(LOCALE);
// It knows which signs belong together, such as the parts of a Tamil letter or of an emoji.
const letters = new Intl.Segmenter(LOCALE);

/**
 * Joins words as in a sentence: A, B and C.
 * @words join, and, comma, names
 */
export function formatList(items: string[]): string {
  return listFormat.format(items);
}

/**
 * Gives the first letters of the first and the last name, for a picture that is missing.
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
 * Counts things with the right word: 1 note, 2 notes. Give the word for many when it doesn't just end with s.
 * @words count, plural, many, items
 */
export function pluralize(count: number, one: string, many = `${one}s`): string {
  return `${formatNumber(count)} ${count === 1 ? one : many}`;
}

/**
 * Shortens a text without cutting a letter or an emoji in half. The dots count as one letter.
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

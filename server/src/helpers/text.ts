import { randomBytes, randomInt } from 'node:crypto';
import { deburr } from 'es-toolkit';
import { CODE_LENGTH, SLUG_TRIES } from '@/constants/limits';

const CODE_SIGNS = '23456789ABCDEFGHJKMNPQRSTUVWXYZ';
const RANDOM_ENDING_BYTES = 4;

/**
 * Turns text into a URL slug: "Hello, World!" becomes "hello-world". Letters of other scripts are kept.
 * @words url, address, name, link
 */
export function slugify(text: string): string {
  const slug = deburr(text)
    .normalize('NFC')
    .toLowerCase()
    .replace(/[\u200c\u200d\ufe0f]/g, '') // zero-width joiners, for example inside Hindi words and emoji
    .replace(/[^\p{L}\p{M}\p{N}]+/gu, '-')
    .replace(/^-|-$/g, '');
  return slug || 'item';
}

/**
 * Creates a slug that isn't taken yet: notes, then notes-2, notes-3 and so on. Two simultaneous requests can still get
 * the same one, so the column needs a unique constraint too.
 * @words url, address, unique, name
 */
export async function makeUniqueSlug(text: string, isTaken: (slug: string) => Promise<boolean>): Promise<string> {
  const slug = slugify(text);
  for (let count = 1; count <= SLUG_TRIES; count += 1) {
    const candidate = count === 1 ? slug : `${slug}-${count}`;
    if (!(await isTaken(candidate))) return candidate;
  }
  return `${slug}-${randomBytes(RANDOM_ENDING_BYTES).toString('hex')}`;
}

/**
 * Creates a short code that is easy to read out, such as ORD-4F7K, without characters that look alike. It is guessable
 * and may repeat, so give its column a unique constraint.
 * @words order, number, random, ticket
 */
export function generateCode(prefix: string, length = CODE_LENGTH): string {
  const signs = Array.from({ length }, () => CODE_SIGNS[randomInt(CODE_SIGNS.length)]);
  return `${prefix}-${signs.join('')}`;
}

/**
 * Normalizes an email address to the form in which it is stored and compared.
 * @words mail, lower, trim
 */
export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

/**
 * Shortens text without splitting a character or an emoji. The ellipsis counts as one character.
 * @words shorten, cut, preview
 */
export function truncate(text: string, maxLength: number): string {
  if (text.length <= maxLength) return text;
  if (maxLength < 1) return '';
  let short = '';
  let count = 0;
  for (const { segment } of new Intl.Segmenter().segment(text)) {
    count += 1;
    if (count > maxLength) return `${short.trimEnd()}…`;
    if (count < maxLength) short += segment;
  }
  return text;
}

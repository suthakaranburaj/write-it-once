import { randomBytes, randomInt } from 'node:crypto';
import { deburr } from 'es-toolkit';
import { CODE_LENGTH, SLUG_TRIES } from '@/constants/limits';

const CODE_SIGNS = '23456789ABCDEFGHJKMNPQRSTUVWXYZ';
const RANDOM_ENDING_BYTES = 4;

/**
 * Makes a text fit for an address: "Hello, World!" becomes "hello-world". Letters of other languages stay.
 * @words url, address, name, link
 */
export function slugify(text: string): string {
  const slug = deburr(text)
    .normalize('NFC')
    .toLowerCase()
    .replace(/[\u200c\u200d\ufe0f]/g, '') // invisible joiners, for example inside of Hindi words and emoji
    .replace(/[^\p{L}\p{M}\p{N}]+/gu, '-')
    .replace(/^-|-$/g, '');
  return slug || 'item';
}

/**
 * Makes a slug that is not taken yet: notes, then notes-2, notes-3 and so on.
 * Two requests at the same moment can still get the same one, so the column needs a unique rule too.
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
 * Makes a short code to read out, such as ORD-4F7K, without letters that look like another one.
 * It is easy to guess and can come twice, so give its column a unique rule.
 * @words order, number, random, ticket
 */
export function generateCode(prefix: string, length = CODE_LENGTH): string {
  const signs = Array.from({ length }, () => CODE_SIGNS[randomInt(CODE_SIGNS.length)]);
  return `${prefix}-${signs.join('')}`;
}

/**
 * Gives an email address in the one form that is saved and compared.
 * @words mail, lower, trim
 */
export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

/**
 * Shortens a text without cutting a letter or an emoji in half. The dots count as one letter.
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

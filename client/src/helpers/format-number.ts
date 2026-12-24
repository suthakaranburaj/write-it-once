import { CURRENCY, LOCALE } from '@/constants/region';
import { messages } from '@/messages/messages';

const BYTES_PER_UNIT = 1024;
const CENTS = 100;

const numberFormat = new Intl.NumberFormat(LOCALE);
const shortFormat = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 1 });
const compactFormat = new Intl.NumberFormat(LOCALE, { notation: 'compact', maximumFractionDigits: 1 });
const percentFormat = new Intl.NumberFormat(LOCALE, { style: 'percent', maximumFractionDigits: 1 });

/**
 * Formats a number with local digit grouping: 12,34,567.891.
 * @words count, comma, thousand, show
 */
export function formatNumber(value: number): string {
  return numberFormat.format(value);
}

/**
 * Formats a large number in short form: 1.5K, 1.5L, 2.5Cr.
 * @words short, lakh, crore, million, views
 */
export function formatCompactNumber(value: number): string {
  return compactFormat.format(value);
}

/**
 * Formats a fraction as a percentage: 0.256 becomes 25.6%.
 * @words share, rate, ratio
 */
export function formatPercent(share: number): string {
  return percentFormat.format(share);
}

/**
 * Formats money. Takes whole cents (or paise), as the server stores them: 12345650 becomes ₹1,23,456.50.
 * @words money, price, rupees, cents
 */
export function formatCurrency(cents: number, currency: string = CURRENCY): string {
  return new Intl.NumberFormat(LOCALE, { style: 'currency', currency }).format(cents / CENTS);
}

/**
 * Formats a file size: 1536 becomes 1.5 KB.
 * @words file, size, megabyte
 */
export function formatBytes(bytes: number): string {
  const units = messages.values.byteUnits;
  let value = bytes;
  let unit = 0;
  // Compares the rounded value, because 1023.99 KB would otherwise show as 1,024 KB.
  while (Math.round(value * 10) / 10 >= BYTES_PER_UNIT && unit < units.length - 1) {
    value /= BYTES_PER_UNIT;
    unit += 1;
  }
  return `${shortFormat.format(value)} ${units[unit] ?? ''}`;
}

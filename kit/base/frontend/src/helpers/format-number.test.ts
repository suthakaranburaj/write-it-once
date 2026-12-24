import { expect, it } from 'vitest';
import { formatBytes, formatCompactNumber, formatCurrency, formatNumber, formatPercent } from '@/helpers/format-number';

it('formats numbers as they are written in India', () => {
  expect(formatNumber(1_234_567.891)).toBe('12,34,567.891');
  expect([950, 1500, 150_000, 25_000_000].map(formatCompactNumber)).toEqual(['950', '1.5K', '1.5L', '2.5Cr']);
  expect(formatPercent(0.256)).toBe('25.6%');
});

it('formats whole cents as money', () => {
  expect(formatCurrency(12_345_650)).toBe('₹1,23,456.50');
  expect(formatCurrency(-2000)).toBe('-₹20.00');
  expect(formatCurrency(1999, 'USD')).toBe('$19.99');
});

it.each([
  [0, '0 B'],
  [1023, '1,023 B'],
  [1536, '1.5 KB'],
  [1_048_575, '1 MB'],
  [5_242_880, '5 MB'],
  [3_298_534_883_328, '3 TB'],
  [2_251_799_813_685_248, '2,048 TB'],
])('%i bytes are %s', (bytes, text) => {
  expect(formatBytes(bytes)).toBe(text);
});

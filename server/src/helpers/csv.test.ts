import { expect, it } from 'vitest';
import { parseCsv, toCsv } from '@/helpers/csv';
import cases from '@tests/cases/csv.json';
import { runSharedCases } from '@tests/support/run-shared-cases';

runSharedCases(cases, { toCsv, parseCsv });

it('writes a date with its time zone, and an object as JSON', () => {
  const rows = [{ day: new Date(0), list: [1, 2] }];
  const columns = [
    { key: 'day', title: 'Day' },
    { key: 'list', title: 'List' },
  ];
  expect(toCsv(rows, columns)).toBe('\ufeffDay,List\r\n1970-01-01T00:00:00.000Z,"[1,2]"\r\n');
});

it('reads a large file quickly, even when a quote is never closed', () => {
  const start = performance.now();
  expect(parseCsv(`a,b\n${'"x ""y""",2\n'.repeat(50_000)}`)).toHaveLength(50_000);
  expect(() => parseCsv(`a\n"${'""'.repeat(200_000)}`)).toThrow(/Line 2/);
  expect(performance.now() - start).toBeLessThan(2000);
});

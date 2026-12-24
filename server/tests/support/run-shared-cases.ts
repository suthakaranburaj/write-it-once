import { expect, it } from 'vitest';
import { HTTP_STATUS } from '@/constants/http-status';

export type SharedCase = {
  helper: string;
  name: string;
  input: unknown[];
  output?: unknown;
  error?: boolean;
  message?: string;
};

const MOMENT = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d{3})?Z$/;

/**
 * Creates one test per case from tests/cases/. Timestamps such as 2026-01-31T18:30:00Z are converted to a Date.
 * @words json, table, each
 */
export function runSharedCases(cases: SharedCase[], helpers: Record<string, (...input: never[]) => unknown>): void {
  it.each(cases)('$helper: $name', ({ helper, input, output, error: shouldFail, message = '' }) => {
    const run = () => helpers[helper]?.(...(readDates(input) as never[]));
    if (shouldFail) {
      const text = expect.stringContaining(message) as string;
      expect(run).toThrow(expect.objectContaining({ statusCode: HTTP_STATUS.wrongInput, message: text }));
    } else expect(run()).toEqual(readDates(output));
  });
}

function readDates(value: unknown): unknown {
  return JSON.parse(JSON.stringify(value), (_, inside: unknown) =>
    typeof inside === 'string' && MOMENT.test(inside) ? new Date(inside) : inside,
  ) as unknown;
}

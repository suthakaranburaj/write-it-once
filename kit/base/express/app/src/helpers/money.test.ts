import { expect, it } from 'vitest';
import { fromCents, toCents } from '@/helpers/money';
import cases from '@tests/cases/money.json';
import { runSharedCases } from '@tests/support/run-shared-cases';

runSharedCases(cases, { toCents, fromCents });

it('fromCents refuses half a cent, because money is never a floating-point number', () => {
  expect(() => fromCents(19.5)).toThrow(/19.5/);
});

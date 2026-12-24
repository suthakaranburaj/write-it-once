import { z } from 'zod';
import { messages } from '@/messages';

const texts = messages.validation;

/**
 * Replaces Zod's error messages with our own shorter ones. createApp calls it once.
 * @words zod, message, text, wording
 */
export function setValidationTexts(): void {
  z.config({ customError: describeProblem });
}

function describeProblem(problem: z.core.$ZodRawIssue): string {
  if (problem.input === undefined) return texts.required;
  switch (problem.code) {
    case 'invalid_type':
      return texts.wrongType[problem.expected] ?? texts.wrongValue;
    case 'invalid_format':
      return texts.wrongFormat;
    case 'invalid_value':
      return texts.chooseOne(problem.values.join(', '));
    case 'too_small':
      return describeTooSmall(problem.origin, Number(problem.minimum), problem.inclusive ?? true);
    case 'too_big':
      return describeTooBig(problem.origin, Number(problem.maximum), problem.inclusive ?? true);
    default:
      return texts.wrongValue;
  }
}

function describeTooSmall(origin: string, minimum: number, isIncluded: boolean): string {
  if (origin === 'string') return minimum === 1 ? texts.required : texts.tooShort(minimum);
  if (origin === 'array' || origin === 'set') return texts.tooFew(minimum);
  if (origin === 'date') return texts.wrongValue;
  return isIncluded ? texts.atLeast(minimum) : texts.moreThan(minimum);
}

function describeTooBig(origin: string, maximum: number, isIncluded: boolean): string {
  if (origin === 'string') return texts.tooLong(maximum);
  if (origin === 'array' || origin === 'set') return texts.tooMany(maximum);
  if (origin === 'date') return texts.wrongValue;
  return isIncluded ? texts.atMost(maximum) : texts.lessThan(maximum);
}

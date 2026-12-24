import { HTTP_STATUS } from '@/constants/http-status';
import { AppError } from '@/helpers/errors';
import { messages } from '@/messages';

const DECIMALS = 2;
const AMOUNT = /^(-?)(\d+)(?:\.(\d+))?$/;

/**
 * Changes an amount such as "199.99" into whole cents (paise), the only form in which money is saved and added up.
 * @words money, price, amount, paise, rupees
 */
export function toCents(amount: string | number, decimals = DECIMALS): number {
  // The text of the number is read, because 19.99 * 100 is 1998.9999999999998.
  const [, sign, whole = '', fraction = ''] = AMOUNT.exec(String(amount)) ?? [];
  const cents = Number(whole + fraction.padEnd(decimals, '0'));
  if (whole === '' || fraction.length > decimals || !Number.isSafeInteger(cents)) {
    throw new AppError(HTTP_STATUS.wrongInput, messages.helpers.wrongAmount(decimals));
  }
  return sign ? 0 - cents : cents; // -cents would turn 0 into -0
}

/**
 * Writes whole cents as an amount: 1999 becomes "19.99".
 * @words money, price, amount, format
 */
export function fromCents(cents: number, decimals = DECIMALS): string {
  if (!Number.isSafeInteger(cents)) throw new Error(messages.helpers.wrongCents(cents));
  const digits = String(Math.abs(cents)).padStart(decimals + 1, '0');
  const whole = `${cents < 0 ? '-' : ''}${digits.slice(0, digits.length - decimals)}`;
  return decimals > 0 ? `${whole}.${digits.slice(-decimals)}` : whole;
}

import { randomBytes } from 'node:crypto';
import { LOG_DEPTH, RANDOM_TOKEN_BYTES } from '@/constants/limits';

const HIDDEN = '[hidden]';
const HIDDEN_NAMES = ['password', 'token', 'secret', 'authorization', 'cookie', 'apikey', 'phone'];
// Both patterns have an upper length limit, so that a very long input can't stall the server.
const LOGIN_IN_ADDRESS = /\b([a-z][a-z\d+.-]{0,20}:\/\/)\S{0,500}@/gi;
const EMAIL = /([\p{L}\p{N}])[\p{L}\p{N}._%+-]{0,63}@([\p{L}\p{N}-]{1,63}\.[\p{L}\p{N}.-]{1,190})/gu;

/**
 * Creates an unguessable, URL-safe random string for links and codes.
 * @words secret, invite, link, code
 */
export function createRandomToken(bytes = RANDOM_TOKEN_BYTES): string {
  return randomBytes(bytes).toString('base64url');
}

/**
 * Returns a copy that is safe to log, without passwords, keys, phone numbers or full email addresses.
 * @words hide, log, private, redact
 */
export function maskSensitive(value: unknown): unknown {
  return mask(value, []);
}

function mask(value: unknown, parents: object[]): unknown {
  if (typeof value === 'string') return maskText(value);
  if (typeof value !== 'object' || value === null || value instanceof Date) return value;
  if (parents.includes(value) || parents.length >= LOG_DEPTH) return '[...]';
  const path = [...parents, value];
  if (Array.isArray(value)) return value.map((item) => mask(item, path));
  if (ArrayBuffer.isView(value)) return `[${String(value.byteLength)} bytes]`;
  // The name, message and stack of an error are not enumerable, so a spread alone would miss them.
  const { name, message, stack, cause } = value as Partial<Error>;
  // eslint-disable-next-line @typescript-eslint/no-misused-spread -- only the fields count here, for a log line
  const fields = value instanceof Error ? { ...value, name, message, stack, cause } : value;
  return Object.fromEntries(
    Object.entries(fields).map(([field, inside]) => [field, isHiddenName(field) ? HIDDEN : mask(inside, path)]),
  );
}

function maskText(text: string): string {
  return text.replace(LOGIN_IN_ADDRESS, `$1${HIDDEN}@`).replace(EMAIL, '$1***@$2');
}

function isHiddenName(name: string): boolean {
  const plain = name.toLowerCase().replace(/[_-]/g, '');
  return HIDDEN_NAMES.some((hidden) => plain.includes(hidden));
}

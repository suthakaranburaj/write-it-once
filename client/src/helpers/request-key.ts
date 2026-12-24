const KEY_BYTES = 16;

/**
 * Creates the idempotency key that lets the server recognize a repeated request. useApiMutation does this
 * automatically.
 * @words idempotency, double, random, id
 */
export function createRequestKey(): string {
  // crypto.randomUUID only exists on https and localhost, and a phone in the same Wi-Fi uses neither.
  const bytes = crypto.getRandomValues(new Uint8Array(KEY_BYTES));
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');
}

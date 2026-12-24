const KEY_BYTES = 16;

/**
 * Makes the key with which the server sees that a request came twice. useApiMutation does this by itself.
 * @words idempotency, double, random, id
 */
export function createRequestKey(): string {
  // Browsers have crypto.randomUUID only on https and localhost, and a phone in the same Wi-Fi uses neither.
  const bytes = crypto.getRandomValues(new Uint8Array(KEY_BYTES));
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');
}

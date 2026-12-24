import { afterEach, expect, it, vi } from 'vitest';
import { createRequestKey } from '@/helpers/request-key';

afterEach(() => {
  vi.unstubAllGlobals();
});

it('creates a request key when crypto.randomUUID does not exist', () => {
  // This is the situation on a phone that opens the page through http://192.168.x.x.
  const getRandomValues = crypto.getRandomValues.bind(crypto);
  vi.stubGlobal('crypto', { getRandomValues });
  const keys = new Set(Array.from({ length: 100 }, createRequestKey));
  expect(keys.size).toBe(100);
  for (const key of keys) expect(key).toMatch(/^[\da-f]{32}$/);
});

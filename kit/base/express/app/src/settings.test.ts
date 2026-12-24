import { expect, it } from 'vitest';
import { readSettings } from '@/settings';

it('names every invalid setting at once and never shows a value', () => {
  expect(() => readSettings({ SERVER_PORT: 'abc', DATABASE_URL: '', LOG_LEVEL: 'secret-value' })).toThrow(
    /SERVER_PORT.*DATABASE_URL.*LOG_LEVEL/s,
  );
  expect(() => readSettings({ LOG_LEVEL: 'secret-value' })).toThrow(
    expect.objectContaining({ message: expect.not.stringContaining('secret-value') as string }),
  );
});

it('fills in defaults for missing or empty settings', () => {
  expect(readSettings({ DATABASE_URL: 'x', SERVER_PORT: '' })).toEqual({
    environment: 'development',
    serverHost: '127.0.0.1',
    serverPort: 4000,
    databaseUrl: 'x',
    allowedOrigins: ['http://localhost:3000'],
    trustedProxies: 0,
    logLevel: 'info',
  });
});

it('splits the allowed origins, and strips what a browser never sends', () => {
  const settings = readSettings({ DATABASE_URL: 'x', ALLOWED_ORIGINS: 'http://a.in/, http://b.in,' });
  expect(settings.allowedOrigins).toEqual(['http://a.in', 'http://b.in']);
});

it.each([
  ['SERVER_PORT', '0'],
  ['SERVER_PORT', '65536'],
  ['TRUSTED_PROXIES', '6'],
  ['TRUSTED_PROXIES', 'true'],
  ['NODE_ENV', 'live'],
])('refuses %s=%s', (name, value) => {
  expect(() => readSettings({ DATABASE_URL: 'x', [name]: value })).toThrow(name);
});

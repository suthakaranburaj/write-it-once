import { defineConfig } from 'vitest/config';

// Tests don't depend on what a student writes into .env, and can't reach the real database by accident.
const testSettings = {
  DATABASE_URL: 'not-used-without-a-database',
  ALLOWED_ORIGINS: 'http://localhost:3000',
  TRUSTED_PROXIES: '0',
  LOG_LEVEL: 'fatal',
};

export default defineConfig({
  resolve: { tsconfigPaths: true },
  test: { include: ['src/**/*.test.ts'], env: testSettings },
});

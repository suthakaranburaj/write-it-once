import { defineConfig } from 'vitest/config';

const databaseTests = [
  'src/database/**/*.test.ts',
  'src/modules/**/*.test.ts',
  'src/middleware/prevent-duplicate.test.ts',
];

// Tests are independent of the user's .env and can't reach the real database by accident.
const testSettings = {
  DATABASE_URL: 'not-used-without-a-database',
  ALLOWED_ORIGINS: 'http://localhost:3000',
  TRUSTED_PROXIES: '0',
  LOG_LEVEL: 'fatal',
};

export default defineConfig({
  resolve: { tsconfigPaths: true },
  test: {
    env: testSettings,
    // Some tests start a whole process, which takes a while on a slow or busy machine.
    testTimeout: 60_000,
    hookTimeout: 60_000,
    projects: [
      { extends: true, test: { name: 'unit', include: ['src/**/*.test.ts'], exclude: databaseTests } },
      {
        extends: true,
        test: {
          name: 'database',
          include: databaseTests,
          fileParallelism: false, // all files share one test database
          globalSetup: 'tests/support/prepare-database.ts',
          setupFiles: 'tests/support/use-test-database.ts',
        },
      },
    ],
  },
});

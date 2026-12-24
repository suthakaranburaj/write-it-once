import { defineConfig } from 'vitest/config';

export default defineConfig({
  resolve: { tsconfigPaths: true },
  test: {
    environment: 'happy-dom',
    include: ['src/**/*.test.{ts,tsx}'],
    setupFiles: 'tests/support/clean-up.ts',
    // Mocks never leak from one test into the next.
    mockReset: true,
    // The tests run alongside the other checks, which takes a while on a slow machine.
    testTimeout: 30_000,
    unstubGlobals: true,
    // Tests are independent of the user's .env.
    env: { BACKEND_URL: 'http://127.0.0.1:4000' },
  },
});

import { defineConfig } from 'vitest/config';

export default defineConfig({
  resolve: { tsconfigPaths: true },
  test: {
    environment: 'happy-dom',
    include: ['src/**/*.test.{ts,tsx}'],
    setupFiles: 'tests/support/clean-up.ts',
    // No test sees the replaced functions of the one before.
    mockReset: true,
    // They run beside the other checks, and that takes a while on a slow computer.
    testTimeout: 30_000,
    unstubGlobals: true,
    // Tests don't depend on what a student writes into .env.
    env: { BACKEND_URL: 'http://127.0.0.1:4000' },
  },
});

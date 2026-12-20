import { defineConfig } from 'vitest/config';

export default defineConfig({
  resolve: { tsconfigPaths: true },
  test: {
    environment: 'happy-dom',
    include: ['src/**/*.test.{ts,tsx}'],
    // Tests don't depend on what a student writes into .env.
    env: { BACKEND_URL: 'http://127.0.0.1:4000' },
  },
});

import type { TestProject } from 'vitest/node';
import { messages } from '@/messages';
import { openTestDatabase } from '@tests/support/open-test-database';

declare module 'vitest' {
  interface ProvidedContext {
    testDatabaseUrl: string;
  }
}

/**
 * Vitest calls this once before all database tests: it finds the test database and brings it up to date.
 * @words setup, vitest, test, migrate
 */
export async function setup(project: TestProject): Promise<() => Promise<void>> {
  const { url, stop } = await openTestDatabase(checkTestDatabaseName);
  project.provide('testDatabaseUrl', url);
  return stop;
}

/**
 * Stops when a database is not made for tests, because the tests empty it.
 * @words safety, name, test
 */
export function checkTestDatabaseName(url: string): void {
  const [address = ''] = url.split(/[?#]/);
  const name = address
    .split('/')
    .at(-1)
    ?.replace(/\.\w+$/, '');
  if (!name?.endsWith('_test')) throw new Error(messages.database.wrongTestDatabase);
}

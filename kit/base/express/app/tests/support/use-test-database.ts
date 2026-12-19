// Vitest runs this file before each file with database tests.
import { afterAll, beforeEach, inject } from 'vitest';
import { closeDatabase } from '@/database/connection';
import { emptyDatabase } from '@tests/support/empty-database';

process.env.DATABASE_URL = inject('testDatabaseUrl');

beforeEach(emptyDatabase);
afterAll(closeDatabase);

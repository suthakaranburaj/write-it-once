import { existsSync } from 'node:fs';
import { loadEnvFile } from 'node:process';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'prisma/config';
import { prepareDatabaseFile } from './src/database/database-file';

const ENV_FILE = fileURLToPath(new URL('../.env', import.meta.url));
if (existsSync(ENV_FILE)) loadEnvFile(ENV_FILE);

// Without an address `prisma generate` still works, so that a fresh copy of the project can be checked.
const url = process.env.DATABASE_URL;
export default defineConfig({
  schema: 'prisma',
  migrations: { path: 'prisma/migrations' },
  datasource: { url: url ? prepareDatabaseFile(url) : '' },
});

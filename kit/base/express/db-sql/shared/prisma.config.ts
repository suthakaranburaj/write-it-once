import { existsSync } from 'node:fs';
import { loadEnvFile } from 'node:process';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'prisma/config';

// Prisma would tell everybody to install its newest version, also when that is only a test version.
process.env.PRISMA_HIDE_UPDATE_MESSAGE = '1';

const ENV_FILE = fileURLToPath(new URL('../.env', import.meta.url));
if (existsSync(ENV_FILE)) loadEnvFile(ENV_FILE);

// Without an address `prisma generate` still works, so that a fresh copy of the project can be checked.
export default defineConfig({
  schema: 'prisma',
  migrations: { path: 'prisma/migrations' },
  datasource: { url: process.env.DATABASE_URL ?? '' },
});

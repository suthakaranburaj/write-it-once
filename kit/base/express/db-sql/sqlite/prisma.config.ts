import { existsSync } from 'node:fs';
import { loadEnvFile } from 'node:process';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'prisma/config';
import { prepareDatabaseFile } from './src/database/database-file';

// Prisma's update notice would send everyone to the newest version, even a pre-release.
process.env.PRISMA_HIDE_UPDATE_MESSAGE = '1';

const ENV_FILE = fileURLToPath(new URL('../.env', import.meta.url));
if (existsSync(ENV_FILE)) loadEnvFile(ENV_FILE);

// `prisma generate` works without a database URL, so a fresh clone can be checked before .env is filled in.
const url = process.env.DATABASE_URL;
export default defineConfig({
  schema: 'prisma',
  migrations: { path: 'prisma/migrations' },
  datasource: { url: url ? prepareDatabaseFile(url) : '' },
});

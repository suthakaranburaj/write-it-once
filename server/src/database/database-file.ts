import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const SERVER_FOLDER = fileURLToPath(new URL('../..', import.meta.url));

/**
 * Resolves the path of the database file against server/ and creates its folder. Otherwise every folder a command is
 * started from would get its own database.
 * @words sqlite, path, file, folder, address
 */
export function prepareDatabaseFile(databaseUrl: string): string {
  // The URL may contain a password, so it isn't printed. The message is inline because Prisma loads this file without
  // the @/ alias.
  if (!databaseUrl.startsWith('file:'))
    throw new Error('DATABASE_URL has to start with file: in a project with SQLite.');
  const file = path.resolve(SERVER_FOLDER, databaseUrl.replace(/^file:/, ''));
  mkdirSync(path.dirname(file), { recursive: true });
  return `file:${file}`;
}

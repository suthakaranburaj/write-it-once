import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const SERVER_FOLDER = fileURLToPath(new URL('../..', import.meta.url));

/**
 * Makes the address of a database file absolute, seen from the folder server/, and makes the folder of the file.
 * Without it, each folder that a command is started in would get a database of its own.
 * @words sqlite, path, file, folder, address
 */
export function prepareDatabaseFile(databaseUrl: string): string {
  // The address may hold a password, so the text doesn't show it. It stands here, because Prisma reads this file without @/.
  if (!databaseUrl.startsWith('file:'))
    throw new Error('DATABASE_URL has to start with file: in a project with SQLite.');
  const file = path.resolve(SERVER_FOLDER, databaseUrl.replace(/^file:/, ''));
  mkdirSync(path.dirname(file), { recursive: true });
  return `file:${file}`;
}

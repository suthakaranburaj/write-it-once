import { readdir, rm } from 'node:fs/promises';
import path from 'node:path';

/** Everything setup may remove at the end. kit/ goes last. */
const KIT_PLACES = [
  ...['kit', '.github/workflows/kit.yml', 'LICENSE', '.agents/skills/setup', '.agents/skills/ml-standards'],
  ...['.agents/skills/frontend-standards', '.agents/skills/database/sql.md', '.agents/skills/database/mongodb.md'],
];

export const isRemovedBySetup = (file) => KIT_PLACES.some((place) => file === place || file.startsWith(`${place}/`));

/**
 * Removes generated files that are ignored by Git and therefore missing from the file list. ESLint would take a
 * leftover client/ folder for a website.
 */
export async function removeLeftovers(targetFolder, { database, hasFrontend }) {
  const leftovers = [
    ...(hasFrontend
      ? []
      : ['.next', 'next-env.d.ts', 'node_modules', 'tsconfig.tsbuildinfo'].map((name) => `client/${name}`)),
    ...(database === 'mongodb' ? ['server/src/database/generated'] : []),
  ];
  for (const file of leftovers) await remove(targetFolder, file);
  if (!hasFrontend && !(await hasFiles(path.join(targetFolder, 'client')))) await remove(targetFolder, 'client');
}

/**
 * Empty folders don't count, because next dev creates some that differ per platform. Any file does, since it may be the
 * user's.
 */
async function hasFiles(folder) {
  const entries = await readdir(folder, { recursive: true, withFileTypes: true }).catch(() => []);
  return entries.some((entry) => !entry.isDirectory());
}

const remove = (targetFolder, file) =>
  rm(path.join(targetFolder, file), { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });

/** Removes what the chosen stack doesn't need. sync-ai-files.mjs then removes the copies as well. */
export async function removeUnused(targetFolder, { database, hasFrontend, hasMlRules, licenceNames }) {
  const unused = [
    '.github/workflows/kit.yml',
    '.agents/skills/setup',
    ...(hasMlRules ? [] : ['.agents/skills/ml-standards']),
    ...(hasFrontend ? [] : ['.agents/skills/frontend-standards']),
    `.agents/skills/database/${database === 'mongodb' ? 'sql' : 'mongodb'}.md`,
    // This is the kit's own licence. If names were given, the project's licence has already replaced it.
    ...(licenceNames.length > 0 ? [] : ['LICENSE']),
  ];
  for (const file of unused) await remove(targetFolder, file);
}

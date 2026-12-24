import { readdir, rm } from 'node:fs/promises';
import path from 'node:path';

/** Everything that setup may take away at its end. kit/ goes last. */
const KIT_PLACES = [
  ...['kit', '.github/workflows/kit.yml', 'LICENSE', '.agents/skills/setup', '.agents/skills/ml-standards'],
  ...['.agents/skills/frontend-standards', '.agents/skills/database/sql.md', '.agents/skills/database/mongodb.md'],
];

export const isRemovedBySetup = (file) => KIT_PLACES.some((place) => file === place || file.startsWith(`${place}/`));

/**
 * Removes what the tools made in the ready project and what no list names, because Git ignores it. A left folder client/
 * would tell ESLint that there is a website.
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

/** Empty folders don't count: next dev makes some, and other ones on Linux. A file of the student does count. */
async function hasFiles(folder) {
  const entries = await readdir(folder, { recursive: true, withFileTypes: true }).catch(() => []);
  return entries.some((entry) => !entry.isDirectory());
}

const remove = (targetFolder, file) =>
  rm(path.join(targetFolder, file), { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });

/** Removes what a project with these answers doesn't need. sync-ai-files.mjs then removes the copies too. */
export async function removeUnused(targetFolder, { database, hasFrontend, hasMlRules, licenceNames }) {
  const unused = [
    '.github/workflows/kit.yml',
    '.agents/skills/setup',
    ...(hasMlRules ? [] : ['.agents/skills/ml-standards']),
    ...(hasFrontend ? [] : ['.agents/skills/frontend-standards']),
    `.agents/skills/database/${database === 'mongodb' ? 'sql' : 'mongodb'}.md`,
    // The one of the kit itself. With names, the project has its own by now.
    ...(licenceNames.length > 0 ? [] : ['LICENSE']),
  ];
  for (const file of unused) await remove(targetFolder, file);
}

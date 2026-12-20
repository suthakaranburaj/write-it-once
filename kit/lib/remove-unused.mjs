import { rm } from 'node:fs/promises';
import path from 'node:path';

/** Everything that setup may take away at its end. kit/ goes last. */
const KIT_PLACES = [
  ...['kit', '.github/workflows/kit.yml', 'LICENSE', '.agents/skills/setup', '.agents/skills/ml-standards'],
  ...['.agents/skills/frontend-standards', '.agents/skills/database/sql.md', '.agents/skills/database/mongodb.md'],
];

export const isRemovedBySetup = (file) => KIT_PLACES.some((place) => file === place || file.startsWith(`${place}/`));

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
  for (const file of unused) await rm(path.join(targetFolder, file), { recursive: true, force: true });
}

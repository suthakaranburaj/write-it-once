import { rm } from 'node:fs/promises';
import path from 'node:path';

/** Removes what a project with these answers doesn't need. sync-ai-files.mjs then removes the copies too. */
export async function removeUnused(targetFolder, { database, hasFrontend, hasMlRules }) {
  const unused = [
    '.agents/skills/setup',
    ...(hasMlRules ? [] : ['.agents/skills/ml-standards']),
    ...(hasFrontend ? [] : ['.agents/skills/frontend-standards']),
    `.agents/skills/database/${database === 'mongodb' ? 'sql' : 'mongodb'}.md`,
  ];
  for (const file of unused) await rm(path.join(targetFolder, file), { recursive: true, force: true });
}

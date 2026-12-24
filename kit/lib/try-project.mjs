import { existsSync } from 'node:fs';
import { copyFile, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { assembleProject } from './assemble.mjs';
import { removeUnused } from './remove-unused.mjs';
import { runSteps } from './run-steps.mjs';

const KIT_FOLDER = fileURLToPath(new URL('..', import.meta.url));
export const REPOSITORY = path.dirname(path.resolve(KIT_FOLDER));
// What a user's project takes directly from this repository, in addition to the parts.
const OWN_FOLDERS = [
  'scripts',
  'docs/decisions',
  '.agents',
  '.claude',
  '.opencode',
  '.cursor',
  '.githooks',
  '.github',
  '.vscode',
];
const OWN_FILES = ['.editorconfig', '.gitattributes', '.nvmrc', 'opencode.jsonc'];

/** Returns the folder in .try/ that try.mjs uses for these choices. */
export function getTryFolder({ database, hasFrontend }) {
  return path.join(REPOSITORY, '.try', `${database}${hasFrontend ? '-frontend' : ''}`);
}

/** Writes all files of a project to a folder without installing anything. */
export async function layOutTryProject({ targetFolder, hasFixtures = false, ...choices }) {
  const answers = {
    name: 'Try project',
    backend: 'express',
    hasMlRules: false,
    licenceNames: [],
    about: 'A project for trying the kit',
    dueDate: 'never',
    ...choices,
  };
  const extraParts = listExtraParts({ database: choices.database, hasFixtures });
  await assembleProject({ kitFolder: KIT_FOLDER, targetFolder, answers, extraParts });
  for (const file of OWN_FILES) await copyFile(path.join(REPOSITORY, file), path.join(targetFolder, file));
  await removeUnused(targetFolder, answers);
}

/** Assembles and installs a project the way setup does. Returns the exit code. */
export async function buildTryProject({ targetFolder, ...choices }) {
  await layOutTryProject({ targetFolder, ...choices });
  await writeSettings(targetFolder, choices.database);
  const steps = [['npm', 'install', '--no-audit', '--no-fund', '--loglevel=error']];
  // The files that setup generates at the end.
  steps.push(...['api-types', 'helper-list', 'sync-ai-files'].map((script) => ['node', `scripts/${script}.mjs`]));
  return runSteps(steps, targetFolder);
}

function listExtraParts({ database, hasFixtures }) {
  const own = OWN_FOLDERS.map((folder) => ({ from: path.join(REPOSITORY, folder), to: folder }));
  if (!hasFixtures) return own;
  const folders = [database === 'mongodb' ? 'mongodb' : 'sql', database];
  return [
    ...own,
    ...[...new Set(folders)].map((folder) => ({ from: path.join(KIT_FOLDER, 'fixtures', folder), to: 'server' })),
  ];
}

/** Returns the URLs of the main database and the test database. */
async function prepareDatabases(database) {
  if (database === 'sqlite') return ['file:./data/app.db', 'file:./data/app_test.db'];
  if (database !== 'postgresql') return null;
  const { DATABASE_NAMES, getDatabaseUrl, startPostgres } = await import('../local-postgres.mjs');
  await startPostgres();
  return DATABASE_NAMES.map(getDatabaseUrl);
}

async function writeSettings(targetFolder, database) {
  const file = path.join(targetFolder, '.env');
  if (!existsSync(file) && existsSync(`${file}.example`)) await copyFile(`${file}.example`, file);
  const addresses = await prepareDatabases(database);
  if (!addresses) return;
  const other = existsSync(file) ? (await readFile(file, 'utf8')).split('\n') : [];
  const kept = other
    .filter((line) => !/^(TEST_)?DATABASE_URL=/.test(line))
    .join('\n')
    .trimEnd();
  const [url, testUrl] = addresses;
  await writeFile(file, `${kept}\nDATABASE_URL="${url}"\nTEST_DATABASE_URL="${testUrl}"\n`.trimStart());
}

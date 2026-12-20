import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { existsSync } from 'node:fs';
import { copyFile, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { assembleProject } from './assemble.mjs';

const KIT_FOLDER = fileURLToPath(new URL('..', import.meta.url));
export const REPOSITORY = path.dirname(path.resolve(KIT_FOLDER));
// What a student's project keeps from the repository itself, beside the parts.
const OWN_FOLDERS = [
  'scripts',
  'e2e',
  'docs/decisions',
  '.agents',
  '.claude',
  '.opencode',
  '.cursor',
  '.githooks',
  '.github',
  '.vscode',
];
const OWN_FILES = ['.editorconfig', '.gitattributes', '.gitignore', '.nvmrc'];

/** Gives the folder in .try/ that try.mjs uses for these choices. */
export function getTryFolder({ database, hasFrontend }) {
  return path.join(REPOSITORY, '.try', `${database}${hasFrontend ? '-frontend' : ''}`);
}

/** Puts a project together in a folder and installs it, the way setup does it for a student. Gives the exit code. */
export async function buildTryProject({ targetFolder, hasFixtures = false, ...choices }) {
  const { database } = choices;
  await assembleProject({
    kitFolder: KIT_FOLDER,
    targetFolder,
    answers: {
      name: 'Try project',
      backend: 'express',
      hasMlRules: false,
      licenceNames: [],
      about: 'A project for trying the kit',
      dueDate: 'never',
      ...choices,
    },
    extraParts: listExtraParts({ database, hasFixtures }),
  });
  for (const file of OWN_FILES) await copyFile(path.join(REPOSITORY, file), path.join(targetFolder, file));
  await writeSettings(targetFolder, database);
  const steps = [['npm', 'install', '--no-audit', '--no-fund', '--loglevel=error']];
  if (database !== 'mongodb') steps.push(['npm', 'exec', '-w', 'server', '--', 'prisma', 'generate']);
  // The same files that setup writes at the end.
  steps.push(['node', 'scripts/api-types.mjs'], ['node', 'scripts/helper-list.mjs']);
  return runSteps(steps, targetFolder);
}

/** Runs commands one after the other and stops at the first one that fails. */
export async function runSteps(steps, cwd) {
  for (const step of steps) {
    const exitCode = await run(step, cwd);
    if (exitCode !== 0) return exitCode;
  }
  return 0;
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

/** Gives the addresses of the real database and of the one for tests. */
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

/** Runs a program and gives its exit code. npm is a .cmd file on Windows, so its JavaScript file is started instead. */
async function run([program, ...options], cwd) {
  const npmFile = path.join(path.dirname(process.execPath), `node_modules/npm/bin/${program}-cli.js`);
  const isNpm = ['npm', 'npx'].includes(program) && existsSync(npmFile);
  const [file, ...start] = isNpm ? [process.execPath, npmFile] : [program === 'node' ? process.execPath : program];
  const [exitCode] = await once(spawn(file, [...start, ...options], { cwd, stdio: 'inherit' }), 'exit');
  return exitCode ?? 1;
}

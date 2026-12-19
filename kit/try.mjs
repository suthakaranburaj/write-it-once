// Puts a project together in .try/ and runs a command in it, for building the kit:
// node kit/try.mjs <postgresql|sqlite|mongodb> [--frontend] [--no-tests] [--fixtures] [-- <command>]
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { copyFile, readFile, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { assembleProject } from './lib/assemble.mjs';

const KIT_FOLDER = path.dirname(fileURLToPath(import.meta.url));
const REPOSITORY = path.dirname(KIT_FOLDER);
const FLAGS = ['--frontend', '--no-tests', '--fixtures'];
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

function readArguments(all) {
  const end = all.includes('--') ? all.indexOf('--') : all.length;
  const [database, ...flags] = all.slice(0, end);
  const unknown = flags.filter((flag) => !FLAGS.includes(flag));
  if (!['postgresql', 'sqlite', 'mongodb'].includes(database) || unknown.length > 0) {
    throw new Error(
      'Use: node kit/try.mjs <postgresql|sqlite|mongodb> [--frontend] [--no-tests] [--fixtures] [-- <command>]',
    );
  }
  const [hasFrontend, hasNoTests, hasFixtures] = FLAGS.map((flag) => flags.includes(flag));
  return { database, hasFrontend, hasTests: !hasNoTests, hasFixtures, command: all.slice(end + 1) };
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
  const { DATABASE_NAMES, getDatabaseUrl, startPostgres } = await import('./local-postgres.mjs');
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

async function tryProject({ command, hasFixtures, ...choices }) {
  const targetFolder = path.join(REPOSITORY, '.try', `${choices.database}${choices.hasFrontend ? '-frontend' : ''}`);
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
    extraParts: listExtraParts({ database: choices.database, hasFixtures }),
  });
  await writeSettings(targetFolder, choices.database);
  const steps = [['npm', 'install', '--no-audit', '--no-fund', '--loglevel=error']];
  if (choices.database !== 'mongodb') steps.push(['npm', 'exec', '-w', 'server', '--', 'prisma', 'generate']);
  if (command.length > 0) steps.push(command);
  for (const step of steps) {
    const exitCode = await run(step, targetFolder);
    if (exitCode !== 0) return exitCode;
  }
  return 0;
}

try {
  process.exitCode = await tryProject(readArguments(process.argv.slice(2)));
} catch (error) {
  console.error(error.message);
  process.exitCode = 2;
}

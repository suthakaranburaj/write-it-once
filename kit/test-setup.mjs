// Runs the real setup in a copy of the kit, followed by what a user would run:
// node kit/test-setup.mjs [--case <1 to 13>]
import { readFile, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { parseArgs } from 'node:util';
import { copyKit } from './lib/copy-kit.mjs';
import { runSteps } from './lib/run-steps.mjs';
import { REPOSITORY } from './lib/try-project.mjs';

const YES_NO = ['yes', 'no'];
// Cases 1 to 12 go through database, then frontend, then tests. Case 6, for example, is SQLite with a frontend and
// without tests.
const CASES = ['postgresql', 'sqlite', 'mongodb'].flatMap((database) =>
  YES_NO.flatMap((frontend) => YES_NO.map((tests) => ({ database, frontend, tests, ml: 'no', licence: 'no' }))),
);
CASES.push({ ...CASES[4], ml: 'yes', licence: 'yes', 'licence-names': 'Asha Rao, Ben Müller' });
const CASE_WITH_BROWSER = 5;
// In this case the ready project runs before setup, as if the user had tried it first. Setup has to
// stop and replace it.
const CASE_AFTER_START = 12;
const OTHER_PORTS = { SERVER_PORT: '4876', CLIENT_PORT: '3876' };
// A commit author, for machines without one.
const AUTHOR = { 'user.name': 'Test', 'user.email': 'test@example.com' };

async function runCase(number) {
  const { database, tests } = CASES[number - 1];
  // A space and a non-English letter, because many users have such folders.
  const folder = path.join(REPOSITORY, '.try/setups', `Prüfung ${number}`);
  await rm(folder, { recursive: true, force: true, maxRetries: 5 });
  copyKit(folder);
  const answers = {
    name: `Case ${number}`,
    about: 'A *try* of the "kit" & more_ 😀',
    due: 'today',
    git: 'start',
    ...CASES[number - 1],
  };
  const setup = ['node', 'kit/setup.mjs', ...Object.entries(answers).flatMap(([name, value]) => [`--${name}`, value])];
  if (number === CASE_AFTER_START && !(await startReadyProject(folder))) return false;
  if ((await runSteps([setup], folder)) !== 0) return false;
  if (database === 'postgresql') await fillInDatabase(folder, `case_${number}`);
  const steps = [
    ...(tests === 'yes' && database !== 'mongodb' ? [['node', 'scripts/start.mjs', '--test-db']] : []),
    ['node', 'scripts/check.mjs'],
    // Runs the Git hooks that setup has installed.
    ['git', 'add', '--all'],
    ['git', 'commit', '--quiet', '-m', 'chore: set up the project'],
    ...(number === CASE_WITH_BROWSER ? [['npx', 'playwright', 'test']] : []),
  ];
  return (await runSteps(steps, folder)) === 0;
}

async function startReadyProject(folder) {
  Object.assign(process.env, OTHER_PORTS);
  const install = ['npm', 'ci', '--no-audit', '--no-fund'];
  const exitCode = await runSteps([install, ['node', 'scripts/start.mjs', '--background']], folder);
  for (const name of Object.keys(OTHER_PORTS)) delete process.env[name];
  return exitCode === 0;
}

/** Writes the database URL to .env, as a user would by hand. */
async function fillInDatabase(folder, name) {
  const { getDatabaseUrl, startPostgres } = await import('./local-postgres.mjs');
  await startPostgres([name]);
  const file = path.join(folder, '.env');
  const text = await readFile(file, 'utf8');
  await writeFile(file, text.replace(/^DATABASE_URL=$/m, `DATABASE_URL="${getDatabaseUrl(name)}"`));
}

Object.entries(AUTHOR).forEach(([name, value], index) => {
  process.env[`GIT_CONFIG_KEY_${index}`] = name;
  process.env[`GIT_CONFIG_VALUE_${index}`] = value;
});
// GitHub sets this variable, but users don't have it. With it, the browser tests look for a browser that setup doesn't
// install.
delete process.env.CI;
process.env.GIT_CONFIG_COUNT = String(Object.keys(AUTHOR).length);

const { values } = parseArgs({ options: { case: { type: 'string' } } });
const numbers = values.case ? [Number(values.case)] : CASES.map((_, index) => index + 1);
if (!numbers.every((number) => CASES[number - 1])) {
  console.error(`Use: node kit/test-setup.mjs [--case <1 to ${CASES.length}>]`);
  process.exitCode = 2;
} else {
  const failed = [];
  for (const number of numbers) if (!(await runCase(number))) failed.push(number);
  console.log(failed.length > 0 ? `Failed: case ${failed.join(', ')}` : `Passed: case ${numbers.join(', ')}`);
  process.exitCode = failed.length > 0 ? 1 : 0;
}

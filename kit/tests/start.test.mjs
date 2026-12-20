// Starts the whole project in a folder with a space, a letter that isn't English, and brackets.
import assert from 'node:assert/strict';
import { spawn, spawnSync } from 'node:child_process';
import { once } from 'node:events';
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { connect, createServer as createPlainServer } from 'node:net';
import path from 'node:path';
import { after, afterEach, before, test } from 'node:test';
import { setTimeout as wait } from 'node:timers/promises';
import { pathToFileURL } from 'node:url';
import { buildTryProject, REPOSITORY } from '../lib/try-project.mjs';
import { createScriptRunner } from './support/try-scripts.mjs';

const SERVER_PORT = 4873;
const CLIENT_PORT = 3873;
const SECRET = 'planted-7f3a';
const DATABASE_URL = `file:./data/${SECRET}.db`;
const HEALTH = `http://127.0.0.1:${SERVER_PORT}/api/v1/health`;
const NOTES = `http://localhost:${CLIENT_PORT}/api/v1/notes`;

const targetFolder = path.join(REPOSITORY, '.try', 'Mess Menü app (1)');
const { read, run, change, undoChanges } = createScriptRunner(targetFolder);
const settingsFile = path.join(targetFolder, '.env');
let settings;

before(async () => {
  const choices = { database: 'sqlite', hasFrontend: true, hasTests: true, name: 'Mess Menü app' };
  assert.equal(await buildTryProject({ targetFolder, ...choices }), 0);
  // BACKEND_URL stays at port 4000, as it does when a student changes only SERVER_PORT.
  settings = read('.env')
    .replace(/^SERVER_PORT=.*$/m, `SERVER_PORT=${SERVER_PORT}`)
    .replace(/^CLIENT_PORT=.*$/m, `CLIENT_PORT=${CLIENT_PORT}`)
    .replace(/^DATABASE_URL=.*$/m, `DATABASE_URL="${DATABASE_URL}"`);
  writeFileSync(settingsFile, settings);
});
afterEach(() => undoChanges());
after(() => {
  run('start', '--stop');
  rmSync(path.join(targetFolder, 'server/data'), { recursive: true, force: true });
});

const isPortUsed = (port) =>
  new Promise((resolve) => {
    const socket = connect(port, 'localhost');
    socket.once('connect', () => resolve(true)).once('error', () => resolve(false));
    socket.once('close', () => socket.destroy());
  });

/** Tries again and again until `check` gives something, and fails after 40 seconds. */
async function waitFor(what, check) {
  const end = performance.now() + 40_000;
  while (performance.now() < end) {
    const result = await check();
    if (result) return result;
    await wait(200);
  }
  return assert.fail(`${what} did not happen. Screen:\n${readIfThere('.run/start.log')}`);
}
const readIfThere = (file) => (existsSync(path.join(targetFolder, file)) ? read(file) : '');
const getHealth = () =>
  fetch(HEALTH).then(
    (answer) => answer.json(),
    () => null,
  );
/** Windows gives a program a black window of its own when nobody hides it. */
function listWindows() {
  if (process.platform !== 'win32') return [];
  const file = path.join(REPOSITORY, 'kit/tests/support/list-windows.ps1');
  const options = ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', file];
  return spawnSync('powershell', options, { encoding: 'utf8' }).stdout.match(/\d+/g) ?? [];
}
const countStarts = () => readIfThere('.run/server.log').split('The server runs on').length - 1;

/** Keeps a port for as long as the work takes. */
async function withServer(server, port, work) {
  server.listen(port, '127.0.0.1');
  await once(server, 'listening');
  try {
    await work();
  } finally {
    server.closeAllConnections?.();
    server.close();
  }
}

test('copies a missing .env, names the settings that are missing and ends with 2', () => {
  rmSync(settingsFile);
  change('.env.example', (text) => text.replace(/^DATABASE_URL=.*$/m, 'DATABASE_URL=\nWEATHER_KEY='));
  const { status, output } = run('start');
  writeFileSync(settingsFile, settings);
  assert.equal(status, 2, output);
  assert.match(output, /Fill in these lines in \.env: DATABASE_URL, WEATHER_KEY\b/);
});

test('names an option that it does not have', () => {
  const { status, output } = run('start', '--backgruond');
  assert.equal(status, 2);
  assert.match(output, /--backgruond.*\n.*--background/);
});

test('says when the packages are not installed', () => {
  const makeOld = (text) => text.replace(/("node_modules\/tsx": \{\s*"version": ")[^"]+/, '$10.0.1');
  for (const changeList of [makeOld, () => '{}']) {
    change('package-lock.json', changeList);
    const { status, output } = run('start');
    undoChanges();
    assert.equal(status, 2, output);
    assert.match(output, /npm install/);
  }
});

test('names a port that no program can use', () => {
  for (const [name, port] of [
    ['SERVER_PORT', '4o50'],
    ['CLIENT_PORT', '99999'],
  ]) {
    change('.env', (text) => text.replace(new RegExp(`^${name}=.*$`, 'm'), `${name}=${port}`));
    const { status, output } = run('start');
    undoChanges();
    assert.equal(status, 2, output);
    assert.equal(output, `${name} in .env has to be a number from 1 to 65535.`);
  }
});

const createOtherApp = () =>
  createServer((_request, response) => {
    response.setHeader('content-type', 'application/json');
    response.end(JSON.stringify({ success: true, data: { status: 'ok', project: 'Other app' } }));
  });

test('names the other project also when the website of this one left its lock file behind', async () => {
  const lock = path.join(targetFolder, 'client/.next/dev/lock');
  mkdirSync(path.dirname(lock), { recursive: true });
  const dead = spawnSync(process.execPath, ['--version']).pid;
  // The number can belong to another program by now, here to this test.
  for (const pid of [dead, process.pid]) {
    writeFileSync(lock, JSON.stringify({ pid, port: CLIENT_PORT, appUrl: `http://localhost:${CLIENT_PORT}` }));
    await withServer(createOtherApp(), CLIENT_PORT, async () => {
      const { status, output } = await runAside('start');
      assert.equal(status, 2, output);
      assert.match(output, new RegExp(`Port ${CLIENT_PORT} is used by the project "Other app"`));
      assert.ok(!output.includes(String(pid)), output);
    });
  }
  rmSync(lock);
});

test('names the other project on the port', async () => {
  const other = createOtherApp();
  // Not with spawnSync, because this process has to answer in the meantime.
  await withServer(other, SERVER_PORT, async () => {
    const { status, output } = await runAside('start');
    assert.equal(status, 2, output);
    const text = `Port ${SERVER_PORT} is used by the project "Other app". Stop it, or change SERVER_PORT in .env.`;
    assert.ok(output.includes(text), output);
  });
  await withServer(createPlainServer(), CLIENT_PORT, async () => {
    const { status, output } = await runAside('start');
    assert.equal(status, 2, output);
    const text = `Port ${CLIENT_PORT} is used by another program. Stop it, or change CLIENT_PORT in .env.`;
    assert.ok(output.includes(text), output);
  });
});

test('--seed puts the example data in, and ends', () => {
  const { status, output } = run('start', '--seed');
  assert.equal(status, 0, output);
  assert.match(output, /6 example notes are saved/);
  assert.ok(!output.includes(DATABASE_URL), output);
});

test('starts in the background, and makes and reads a note through the frontend address', async () => {
  const windows = listWindows();
  const { status, output } = run('start', '--background');
  assert.equal(status, 0, output);
  assert.match(output, new RegExp(`http://localhost:${CLIENT_PORT}\\b`));
  assert.ok(!output.includes(DATABASE_URL), output);
  const added = listWindows().filter((window) => !windows.includes(window));
  assert.deepEqual(added, [], 'No program opens a window');
  const body = JSON.stringify({ title: 'Made through the frontend' });
  const made = await fetch(NOTES, { method: 'POST', headers: { 'content-type': 'application/json' }, body });
  assert.equal(made.status, 201);
  const { data } = await (await fetch(`${NOTES}?search=through`)).json();
  assert.equal(data[0].title, 'Made through the frontend');
});

test('while it runs, the database still takes example data and a change of a table', () => {
  const { status, output } = run('start', '--seed');
  assert.equal(status, 0, output);
  const change = spawnSync('npm run database:change -w server -- --name nothing_new', {
    cwd: targetFolder,
    encoding: 'utf8',
    shell: true,
  });
  assert.equal(change.status, 0, change.stdout + change.stderr);
});

test('says that the project is already running, and starts nothing', async () => {
  const starts = countStarts();
  const { pid } = JSON.parse(read('.run/start.json'));
  for (const options of [[], ['--background']]) {
    const { status, output } = run('start', ...options);
    assert.equal(status, 0, output);
    assert.match(output, /already running/);
    assert.match(output, new RegExp(`http://localhost:${CLIENT_PORT}\\b`));
  }
  assert.equal(countStarts(), starts);
  assert.equal(JSON.parse(read('.run/start.json')).pid, pid);
});

test('a saved change restarts the server and does not count as a crash', async () => {
  for (const text of ['Change 1', 'Change 2', 'Change 3', 'Change 4', 'Change 5']) {
    change('server/src/messages/server.messages.ts', (old) => old.replace(/healthy: '.*'/, `healthy: '${text}'`));
    await waitFor(text, async () => (await getHealth())?.message === text);
  }
  assert.ok(!read('.run/start.log').includes('crashed'));
  const starts = countStarts();
  // The server never loads a test file, so that one does not count.
  change('server/src/app.test.ts', (old) => `${old}\n`);
  await wait(3000);
  assert.equal(countStarts(), starts);
});

test('starts the server again after a crash, at most three times in a row', async () => {
  await waitFor('The server', getHealth);
  const starts = countStarts();
  change('server/src/main.ts', (old) => `${old}\nsetTimeout(() => {\n  throw new Error('planted bug');\n}, 300);\n`);
  await waitFor('The fourth start', () => countStarts() === starts + 4);
  const screen = await waitFor('The error', () => {
    const text = readIfThere('.run/start.log');
    return text.includes('planted bug') && /crashed 4 times/.test(text) && text;
  });
  await wait(1500);
  assert.equal(countStarts(), starts + 4);
  assert.equal(screen.split('Error: planted bug').length - 1, 1, `The same error is shown once:\n${screen}`);
  // The frontend is still there and says what is wrong.
  assert.notEqual((await fetch(NOTES)).status, 200);
  const { status, output } = run('start', '--background');
  assert.equal(status, 2, output);
  assert.match(output, /\.run\/start\.log[^]*node scripts\/start\.mjs --stop/);
  assert.ok(!output.includes('taskkill'), output);

  undoChanges();
  await waitFor('The start after the correction', async () => (await getHealth())?.data.status === 'ok');
});

test('gives no value of .env to the frontend and prints none', async () => {
  const page = await (await fetch(`http://localhost:${CLIENT_PORT}/`)).text();
  assert.ok(!page.includes(SECRET));
  for (const file of ['start.log', 'server.log', 'frontend.log', 'start.json']) {
    assert.ok(!read(`.run/${file}`).includes(DATABASE_URL), file);
  }
});

test('hides an address and its password, but not the name of the database, because files have the same name', async () => {
  const address = 'postgresql://asha:kX9/v@Q2mB7@db.example.com:5432/students';
  change('.env', (text) => `${text}\nOTHER_URL="${address}"\nMAIL_KEY=mk-4471-aa\n`);
  const { readSettings } = await import(pathToFileURL(path.join(targetFolder, 'scripts/lib/settings-file.mjs')));
  const { hideValues } = readSettings(targetFolder);
  assert.equal(hideValues(`no answer from ${address}`), 'no answer from <OTHER_URL>');
  assert.equal(hideValues('wrong password kX9/v@Q2mB7, key mk-4471-aa'), 'wrong password <OTHER_URL>, key <MAIL_KEY>');
  const place = 'server/src/modules/students/students.service.ts:1:53, database "students" at db.example.com';
  assert.equal(hideValues(place), place);
});

test('--stop ends both sides, and both ports are free', async () => {
  const { pid } = JSON.parse(read('.run/start.json'));
  const { status, output } = run('start', '--stop');
  assert.equal(status, 0, output);
  assert.equal(await isPortUsed(SERVER_PORT), false);
  assert.equal(await isPortUsed(CLIENT_PORT), false);
  assert.throws(() => process.kill(pid, 0), { code: 'ESRCH' });
  assert.equal(existsSync(path.join(targetFolder, '.run/start.json')), false);
  assert.match(run('start', '--stop').output, /nothing/i);
});

test('says so when only the frontend is left from a closed terminal', async () => {
  const next = path.join(targetFolder, 'node_modules/next/dist/bin/next');
  const options = { cwd: path.join(targetFolder, 'client'), stdio: 'ignore' };
  const left = spawn(process.execPath, [next, 'dev', '-p', String(CLIENT_PORT)], options);
  try {
    await waitFor('The frontend', () => existsSync(path.join(targetFolder, 'client/.next/dev/lock')));
    const { status, output } = run('start', '--background');
    assert.equal(status, 2, output);
    assert.match(output, /website of this project still runs/);
    assert.match(output, /\d{2,}/, 'the number of the process');
    assert.equal(await getHealth(), null);
  } finally {
    left.kill();
    await once(left, 'exit');
  }
});

test('shows a mistake in the code at the first start, and leaves nothing running', async () => {
  change('server/src/main.ts', (old) => `${old}\nthrow new Error('planted at start');\n`);
  const { status, output } = run('start', '--background');
  assert.equal(status, 1, output);
  assert.match(output, /planted at start/);
  assert.equal(await isPortUsed(CLIENT_PORT), false);
});

test('--test-db makes a database that ends in _test', () => {
  const { status, output } = run('start', '--test-db');
  assert.equal(status, 0, output);
  assert.match(read('.env'), new RegExp(`^TEST_DATABASE_URL="file:./data/${SECRET}_test.db"$`, 'm'));
  writeFileSync(settingsFile, settings);
});

/** Like run, but this process can do something else in the meantime. */
async function runAside(script, ...options) {
  const program = spawn(process.execPath, [`scripts/${script}.mjs`, ...options], { cwd: targetFolder });
  let output = '';
  for (const stream of [program.stdout, program.stderr]) stream.on('data', (text) => (output += text));
  const [status] = await once(program, 'close');
  return { status, output };
}

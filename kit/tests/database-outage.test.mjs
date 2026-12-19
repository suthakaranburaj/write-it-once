// Needs the internet for the first install, and starts the local PostgreSQL.
import assert from 'node:assert/strict';
import { spawn, spawnSync } from 'node:child_process';
import { once } from 'node:events';
import path from 'node:path';
import { after, before, test } from 'node:test';
import { setTimeout as wait } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';
import { startPostgres, stopPostgres, useDatabase } from '../local-postgres.mjs';

const REPOSITORY = fileURLToPath(new URL('../..', import.meta.url));
const SERVER = path.join(REPOSITORY, '.try/postgresql/server');
const PORT = 4871;

const run = (cwd, ...options) => spawnSync(process.execPath, options, { cwd, encoding: 'utf8' });
let server;

async function ask(address) {
  const answer = await fetch(`http://127.0.0.1:${PORT}/api/v1${address}`, { signal: AbortSignal.timeout(15_000) });
  return { status: answer.status, body: await answer.json() };
}

function startServer() {
  server = spawn(process.execPath, ['--import', 'tsx', 'src/main.ts'], {
    cwd: SERVER,
    env: { ...process.env, SERVER_PORT: String(PORT) },
    stdio: 'ignore',
  });
}

/** Asks again until the answer has this status, and gives the seconds that it took. */
async function waitForStatus(address, status, seconds) {
  const start = performance.now();
  for (;;) {
    const answer = await ask(address).catch((error) => ({ status: error.message }));
    const passed = (performance.now() - start) / 1000;
    if (answer.status === status) return passed;
    assert.ok(passed < seconds, `${address} still gives ${answer.status} after ${seconds} seconds`);
    await wait(250);
  }
}

before(async () => {
  await startPostgres();
  await useDatabase((client) => client.query('DROP DATABASE notes WITH (FORCE)'));
  const prepared = run(REPOSITORY, 'kit/try.mjs', 'postgresql', '--', 'npm', 'run', 'database:update', '-w', 'server');
  assert.equal(prepared.status, 0, prepared.stderr);
});
after(async () => {
  server?.kill('SIGKILL');
  await stopPostgres();
});

test('the seed adds six notes, but only once', async () => {
  for (const text of [/6 example notes/, /has notes already/]) {
    const { status, stdout, stderr } = run(SERVER, '--import', 'tsx', 'scripts/seed.ts');
    assert.equal(status, 0, stderr);
    assert.match(stdout, text);
  }
});

test('the server lives through an outage of the database and works again by itself', async () => {
  startServer();
  await waitForStatus('/health', 200, 20);
  assert.equal((await ask('/notes')).body.data.length, 6);

  await stopPostgres();
  const start = performance.now();
  const { status, body } = await ask('/notes');
  assert.ok(performance.now() - start < 12_000);
  assert.equal(status, 500);
  const { request_id: requestId, ...answer } = body;
  assert.match(requestId, /^[\da-f-]{36}$/);
  assert.deepEqual(answer, {
    success: false,
    status_code: 500,
    message: 'Something went wrong. Please try again.',
    data: null,
    errors: [],
  });
  assert.equal((await ask('/health')).status, 503);
  assert.equal(server.exitCode, null);

  await startPostgres();
  await waitForStatus('/notes', 200, 15);
  await waitForStatus('/health', 200, 15);
});

test('the server can start before the database does', async () => {
  server.kill('SIGKILL');
  await once(server, 'exit');
  await stopPostgres();
  startServer();
  await waitForStatus('/health', 503, 20);
  await startPostgres();
  await waitForStatus('/notes', 200, 15);
});

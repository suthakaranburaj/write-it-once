// Needs an internet connection for the install and for npm audit.
import assert from 'node:assert/strict';
import { spawn, spawnSync } from 'node:child_process';
import { once } from 'node:events';
import { readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createServer, request } from 'node:http';
import { networkInterfaces } from 'node:os';
import path from 'node:path';
import { after, before, test } from 'node:test';
import { setTimeout as wait } from 'node:timers/promises';
import { buildTryProject, getTryFolder } from '../lib/try-project.mjs';

const SECRET = 'planted-7f3a';
const BACKEND_PORT = 4872;
const CLIENT_PORT = 3872;

const choices = { database: 'sqlite', hasFrontend: true, hasTests: true };
const project = getTryFolder(choices);
const client = path.join(project, 'client');
const settingsFile = path.join(project, '.env');
const next = path.join(project, 'node_modules/next/dist/bin/next');
const started = [];
let settings;

const backend = createServer((request, response) => {
  response.setHeader('content-type', 'application/json');
  response.end(JSON.stringify({ path: request.url }));
});

before(async () => {
  assert.equal(await buildTryProject({ targetFolder: project, ...choices }), 0);
  settings = readFileSync(settingsFile, 'utf8');
  const changed = settings.replace(/^(BACKEND_URL|DATABASE_URL)=.*\n/gm, '');
  const added = `DATABASE_URL="file:./data/${SECRET}.db"\nBACKEND_URL=http://127.0.0.1:${BACKEND_PORT}\n`;
  writeFileSync(settingsFile, `${changed}${added}`);
  backend.listen(BACKEND_PORT, '127.0.0.1');
  await once(backend, 'listening');
});

after(async () => {
  for (const program of started) await stop(program);
  backend.close();
  writeFileSync(settingsFile, settings);
  rmSync(path.join(project, '.git'), { recursive: true, force: true });
});

async function stop(program) {
  if (program.exitCode !== null || program.signalCode !== null) return;
  program.kill();
  await once(program, 'exit');
}

/** Starts Next.js and waits until its start page responds. */
async function startNext(command, port) {
  const program = spawn(process.execPath, [next, command, '-p', String(port)], { cwd: client, stdio: 'ignore' });
  started.push(program);
  for (let tries = 0; tries < 240; tries += 1) {
    const answer = await fetch(`http://127.0.0.1:${port}/`).catch(() => null);
    if (answer?.ok) return program;
    assert.equal(program.exitCode, null, `next ${command} ended`);
    await wait(250);
  }
  throw new Error(`next ${command} did not answer`);
}

const git = (...options) => {
  const { status, stdout, stderr } = spawnSync('git', options, { cwd: project, encoding: 'utf8' });
  assert.equal(status, 0, stderr);
  return stdout;
};

test('a planted secret is not in any file of the finished build', () => {
  const { status, stdout, stderr } = spawnSync(process.execPath, [next, 'build'], { cwd: client, encoding: 'utf8' });
  assert.equal(status, 0, stdout + stderr);
  const files = readdirSync(path.join(client, '.next'), { recursive: true, withFileTypes: true });
  const withSecret = files
    .filter((entry) => entry.isFile())
    .map((entry) => path.join(entry.parentPath, entry.name))
    .filter((file) => readFileSync(file).includes(SECRET));
  assert.ok(files.length > 50);
  assert.deepEqual(withSecret, []);
});

test('proxies /api, sends three security headers and no x-powered-by', async () => {
  await startNext('start', CLIENT_PORT);
  const address = `http://127.0.0.1:${CLIENT_PORT}`;
  const passedOn = await fetch(`${address}/api/v1/notes?search=a%20b`);
  assert.deepEqual(await passedOn.json(), { path: '/api/v1/notes?search=a%20b' });
  const { headers } = await fetch(address);
  assert.equal(headers.get('x-content-type-options'), 'nosniff');
  assert.equal(headers.get('referrer-policy'), 'strict-origin-when-cross-origin');
  assert.equal(headers.get('x-frame-options'), 'SAMEORIGIN');
  assert.equal(headers.get('x-powered-by'), null);
});

test('the start page shows the name and the next step, because an empty page looks broken', async () => {
  const page = await (await fetch(`http://127.0.0.1:${CLIENT_PORT}`)).text();
  assert.match(page, /<h1[^>]*>Try project<\/h1>/);
  assert.match(page, /<p>It runs\. Tell your AI what to build first\.<\/p>/);
});

test('the install has no known high-severity vulnerability', () => {
  const { status, stdout, stderr } = spawnSync('npm audit --audit-level=high', {
    cwd: project,
    encoding: 'utf8',
    shell: true,
  });
  assert.equal(status, 0, stdout + stderr);
});

test('the first start of next dev changes no files', async () => {
  rmSync(path.join(client, '.next/dev'), { recursive: true, force: true });
  git('init', '--quiet');
  git('add', '--all');
  git('-c', 'user.name=Test', '-c', 'user.email=test@example.com', 'commit', '--quiet', '-m', 'chore: start');
  await startNext('dev', CLIENT_PORT + 1);
  assert.equal(git('status', '--porcelain'), '');
});

const ownAddress = Object.values(networkInterfaces())
  .flat()
  .find(({ family, internal }) => family === 'IPv4' && !internal)?.address;

/**
 * Opens the connection that next dev uses to push changes. Without it, a page never becomes interactive in development.
 */
async function openChangesLine(origin) {
  const ask = request({
    port: CLIENT_PORT + 1,
    path: '/_next/hmr?id=test',
    headers: {
      origin,
      connection: 'Upgrade',
      upgrade: 'websocket',
      'sec-websocket-version': 13,
      'sec-websocket-key': Buffer.from('sixteen letters!').toString('base64'),
    },
  }).end();
  return new Promise((resolve) => {
    ask.once('upgrade', (_, socket) => {
      socket.destroy();
      resolve(true);
    });
    for (const event of ['response', 'error']) ask.once(event, () => resolve(false));
  });
}

test('a phone on the same network can use the page in development', { skip: !ownAddress }, async () => {
  assert.equal(await openChangesLine(`http://${ownAddress}:${CLIENT_PORT + 1}`), true);
  assert.equal(await openChangesLine('http://other.example.com'), false);
});

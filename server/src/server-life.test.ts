import { type ChildProcess, fork, spawn } from 'node:child_process';
import { once } from 'node:events';
import { type AddressInfo, createServer } from 'node:net';
import type { Readable } from 'node:stream';
import { text } from 'node:stream/consumers';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { messages } from '@/messages';
import { EXIT_CODES } from '@/server-life';

const started: ChildProcess[] = [];
let port = 0;

/** Starts a program of the server as a real process of its own. */
function start(file: string, options: { words?: string[]; env?: Record<string, string> } = {}) {
  const child = fork(file, [String(port), ...(options.words ?? [])], {
    execArgv: ['--import', 'tsx'],
    stdio: ['ignore', 'pipe', 'pipe', 'ipc'],
    env: { ...process.env, LOG_LEVEL: 'info', ...options.env },
  });
  started.push(child);
  const output = Promise.all([child.stdout, child.stderr].map((stream) => text(stream as Readable))).then((parts) =>
    parts.join(''),
  );
  return { child, output, exitCode: once(child, 'exit').then(([code]) => code as number) };
}

async function listen(wanted: number) {
  const server = createServer().listen(wanted, '127.0.0.1');
  await once(server, 'listening');
  return server;
}

async function isPortFree() {
  try {
    (await listen(port)).close();
    return true;
  } catch {
    return false;
  }
}

const ask = () => fetch(`http://127.0.0.1:${port}/slow`);
const waitUntilItAnswers = () =>
  vi.waitFor(async () => (await fetch(`http://127.0.0.1:${port}/nothing`)).status, { timeout: 15_000, interval: 50 });

beforeEach(async () => {
  const server = await listen(0);
  port = (server.address() as AddressInfo).port;
  server.close();
});

afterEach(() => {
  for (const child of started.splice(0)) child.kill('SIGKILL');
});

it('finishes an open request and work in the background, closes the database and ends with 0', async () => {
  const { child, output, exitCode } = start('tests/support/slow-server.ts');
  await waitUntilItAnswers();
  const answer = ask();
  await new Promise((resolve) => setTimeout(resolve, 100));
  child.send({ type: 'stop' });
  expect((await answer).status).toBe(200);
  const finished = performance.now();
  expect(await exitCode).toBe(EXIT_CODES.stopped);
  expect(performance.now() - finished).toBeLessThan(2000);
  expect(await output).toMatch(/background work done.*database closed/s);
});

it('stops by itself when the program that started it is gone', async () => {
  const parent = spawn(
    process.execPath,
    [
      '--input-type=module',
      '--eval',
      `import { fork } from 'node:child_process';
       fork('tests/support/slow-server.ts', ['${port}'], { execArgv: ['--import', 'tsx'], stdio: 'ignore' });`,
    ],
    { stdio: 'ignore' },
  );
  started.push(parent);
  await waitUntilItAnswers();
  expect(await isPortFree()).toBe(false);
  parent.kill('SIGKILL');
  await vi.waitFor(
    async () => {
      expect(await isPortFree()).toBe(true);
    },
    { timeout: 10_000, interval: 100 },
  );
});

it.each([
  ['an error', 'throw'],
  ['a promise nobody handles', 'reject'],
  ['an error while the computer is busy', 'busy'],
])('logs %s outside a request, stops and ends with 1', async (_, event) => {
  // With one thread, whatever writes in the background has to wait for the work of "busy".
  const env = { UV_THREADPOOL_SIZE: '1' };
  const { output, exitCode } = start('tests/support/crashing-server.ts', { words: [event], env });
  expect(await exitCode).toBe(EXIT_CODES.crashed);
  expect(await output).toMatch(/"level":"fatal".*planted error.*database closed/s);
});

it.each(['SIGINT', 'SIGTERM'])('ends with 0 on %s', async (signal) => {
  const { output, exitCode } = start('tests/support/crashing-server.ts', { words: [signal] });
  expect(await exitCode).toBe(EXIT_CODES.stopped);
  expect(await output).toContain('database closed');
});

it('ends with 2 and one plain line when the port is used', async () => {
  const other = await listen(port);
  const { output, exitCode } = start('src/main.ts', {
    env: { SERVER_HOST: '127.0.0.1', SERVER_PORT: String(port), DATABASE_URL: 'postgresql://nobody@127.0.0.1:1/x' },
  });
  expect(await exitCode).toBe(EXIT_CODES.cannotStart);
  expect(await output).toBe(`${messages.server.portUsed(port)}\n`);
  other.close();
});

it('ends with 2 and the names when a setting is missing', async () => {
  const { output, exitCode } = start('src/main.ts', { env: { DATABASE_URL: '', SERVER_PORT: 'secret-value' } });
  expect(await exitCode).toBe(EXIT_CODES.cannotStart);
  const line = await output;
  expect(line).toMatch(/^.*SERVER_PORT.*DATABASE_URL.*\n$/);
  expect(line).not.toMatch(/secret-value| at /);
});

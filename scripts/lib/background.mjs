import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, openSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { uptime } from 'node:os';
import path from 'node:path';
import { setTimeout as wait } from 'node:timers/promises';
import { isProcessAlive } from './end-program.mjs';
import { EXIT_CODES } from './exit-codes.mjs';
import { messages } from './messages.mjs';
import { shorten } from './program-output.mjs';

const CHECK_MS = 250;
const STOP_WAIT_MS = 30_000;

const getFiles = (root) => ({
  state: path.join(root, '.run/start.json'),
  stop: path.join(root, '.run/stop'),
  screen: path.join(root, '.run/start.log'),
});

/** Starts a second start.mjs that stays open without a window, and waits until both sides answer. */
export async function startInBackground(root) {
  const { state, stop, screen } = getFiles(root);
  mkdirSync(path.dirname(state), { recursive: true });
  for (const file of [state, stop]) rmSync(file, { force: true });
  const output = openSync(screen, 'w');
  const program = spawn(process.execPath, ['scripts/start.mjs', '--keep-running'], {
    cwd: root,
    detached: true,
    windowsHide: true,
    stdio: ['ignore', output, output],
  });
  let exitCode = null;
  program.once('exit', (code) => {
    exitCode = code ?? EXIT_CODES.failed;
  });
  while (exitCode === null && !readState(state)?.isReady) await wait(CHECK_MS);
  console.log(shorten(readFileSync(screen, 'utf8').trim().split('\n')));
  program.unref();
  return exitCode ?? EXIT_CODES.done;
}

/** Writes down that this process keeps the project running, and calls onStop when --stop asks for the end. */
export function announceBackground(root, onStop) {
  const { state, stop } = getFiles(root);
  const startedAt = Date.now();
  const write = (isReady) => writeFileSync(state, `${JSON.stringify({ pid: process.pid, startedAt, isReady })}\n`);
  write(false);
  const timer = setInterval(() => {
    if (existsSync(stop)) onStop();
  }, CHECK_MS);
  return {
    setReady: () => write(true),
    end() {
      clearInterval(timer);
      for (const file of [state, stop]) rmSync(file, { force: true });
    },
  };
}

/** Asks the process that --background started to end, and waits for it. It never ends a process by its number. */
export async function stopBackground(root) {
  const files = getFiles(root);
  const state = readState(files.state);
  if (!isAlive(state)) {
    rmSync(files.state, { force: true });
    console.log(messages.nothingInBackground);
    return EXIT_CODES.done;
  }
  writeFileSync(files.stop, '');
  const end = performance.now() + STOP_WAIT_MS;
  while (isAlive(state) && performance.now() < end) await wait(CHECK_MS);
  const isStopped = !isAlive(state);
  console.log(isStopped ? messages.stopped : messages.notStopped);
  return isStopped ? EXIT_CODES.done : EXIT_CODES.failed;
}

/** Says what a start with --background is doing: nothing (null), 'starting' or 'running'. */
export function getBackgroundState(root) {
  const state = readState(getFiles(root).state);
  if (!isAlive(state)) return null;
  return state.isReady ? 'running' : 'starting';
}

function readState(file) {
  try {
    return JSON.parse(readFileSync(file, 'utf8'));
  } catch {
    return null;
  }
}

/** After a power cut the file is still there, and its number can belong to another program by now. */
function isAlive(state) {
  const computerStart = Date.now() - uptime() * 1000;
  return Boolean(state) && state.startedAt >= computerStart && isProcessAlive(state.pid);
}

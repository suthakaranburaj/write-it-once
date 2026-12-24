import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, watch } from 'node:fs';
import path from 'node:path';
import { endProgram } from './end-program.mjs';
import { EXIT_CODES } from './exit-codes.mjs';
import { messages } from './messages.mjs';

const MAX_CRASHES = 3;
const IN_A_ROW_MS = 60_000;
const MORE_CHANGES_MS = 300;
// The server itself takes up to 12 seconds to finish its open requests.
const STOP_WAIT_MS = 15_000;

/**
 * Runs the server and restarts it after a crash or a saved change. onEnd receives the exit code if the server isn't
 * restarted automatically. After too many crashes, only a saved change starts it again.
 */
export function keepServerRunning({ root, log, screen, onEnd }) {
  const source = path.join(root, 'server/src');
  let program;
  let crashes = 0;
  let isEnding = false;
  let seen = readState(source);

  const start = () => {
    const startedAt = performance.now();
    const own = startServer(root, log);
    program = own;
    // "close" fires after the last line of output, so the error is on the screen before the next start.
    own.once('close', (exitCode) => {
      if (isEnding || own !== program) return;
      if (isCrash(exitCode)) afterCrash(performance.now() - startedAt);
      else onEnd(exitCode);
    });
  };
  const afterCrash = (ranMs) => {
    crashes = ranMs < IN_A_ROW_MS ? crashes + 1 : 1;
    screen.flush();
    screen.add(crashes > MAX_CRASHES ? messages.crashedTooOften(crashes) : messages.crashed(crashes, MAX_CRASHES));
    if (crashes > MAX_CRASHES) onEnd(EXIT_CODES.failed);
    else start();
  };
  const stop = () => {
    const own = program;
    program = undefined;
    return stopServer(own);
  };
  const restartAfterChange = async () => {
    const now = readState(source);
    // Windows also reports files that were only read.
    if (now === seen || isEnding) return;
    seen = now;
    crashes = 0;
    await stop();
    if (!isEnding) start();
  };

  const watcher = watchFolder(source, restartAfterChange);
  start();
  return {
    async stop() {
      isEnding = true;
      watcher.close();
      await stop();
    },
  };
}

function startServer(root, log) {
  const stdio = ['ignore', 'pipe', 'pipe', 'ipc'];
  // Without windowsHide, every background start opens a console window on Windows.
  const options = { cwd: path.join(root, 'server'), stdio, windowsHide: true };
  const program = spawn(process.execPath, ['--import', 'tsx', 'src/main.ts'], options);
  log.follow(program);
  return program;
}

const isCrash = (exitCode) => exitCode !== EXIT_CODES.done && exitCode !== EXIT_CODES.cannotStart;

/** Asks the server to finish its open requests and exit. */
async function stopServer(program) {
  await endProgram(program, () => program.connected && program.send({ type: 'stop' }), STOP_WAIT_MS);
}

/** Calls onChange once changes have settled. Calls never overlap. */
function watchFolder(folder, onChange) {
  let timer;
  let running = Promise.resolve();
  const watcher = watch(folder, { recursive: true }, () => {
    clearTimeout(timer);
    timer = setTimeout(() => {
      running = running.then(onChange);
    }, MORE_CHANGES_MS);
  });
  return {
    close() {
      clearTimeout(timer);
      watcher.close();
    },
  };
}

/**
 * Returns a string that changes whenever a source file of the server changes. Test files are ignored, because the
 * server never loads them.
 */
function readState(folder) {
  return readdirSync(folder, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile() && !entry.name.endsWith('.test.ts'))
    .map((entry) => `${path.join(entry.parentPath, entry.name)} ${readFingerprint(entry)}`)
    .sort()
    .join('\n');
}

/** Hashes the content instead of comparing timestamps, because check.mjs regenerates identical database code. */
function readFingerprint(entry) {
  try {
    return createHash('sha1')
      .update(readFileSync(path.join(entry.parentPath, entry.name)))
      .digest('hex');
  } catch {
    // Some editors remove a file for a moment while saving it.
    return 'gone';
  }
}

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
// The server itself finishes its open requests for at most 12 seconds.
const STOP_WAIT_MS = 15_000;

/**
 * Runs the server, and starts it again after a crash and after a saved change. onEnd gets the exit code when it doesn't
 * start again by itself. After too many crashes a saved change still starts it.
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
    // "close" comes after the last line of output, so the error is on the screen before the next start.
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
    // Windows also reports a file that was only read.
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
  // Without windowsHide, every start in the background opens a black window on Windows.
  const options = { cwd: path.join(root, 'server'), stdio, windowsHide: true };
  const program = spawn(process.execPath, ['--import', 'tsx', 'src/main.ts'], options);
  log.follow(program);
  return program;
}

const isCrash = (exitCode) => exitCode !== EXIT_CODES.done && exitCode !== EXIT_CODES.cannotStart;

/** Asks the server to finish its open requests and to end. */
async function stopServer(program) {
  await endProgram(program, () => program.connected && program.send({ type: 'stop' }), STOP_WAIT_MS);
}

/** Calls onChange when nothing more has changed for a moment. One call waits for the other. */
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

/** Gives one text that changes when a file of the server changes. Test files don't count, because it never loads them. */
function readState(folder) {
  return readdirSync(folder, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile() && !entry.name.endsWith('.test.ts'))
    .map((entry) => `${path.join(entry.parentPath, entry.name)} ${readFingerprint(entry)}`)
    .sort()
    .join('\n');
}

/** From the content and not from the time, because check.mjs writes the same database code again. */
function readFingerprint(entry) {
  try {
    return createHash('sha1')
      .update(readFileSync(path.join(entry.parentPath, entry.name)))
      .digest('hex');
  } catch {
    // An editor can take a file away for a moment while it saves.
    return 'gone';
  }
}

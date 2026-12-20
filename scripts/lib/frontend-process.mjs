import { spawn } from 'node:child_process';
import path from 'node:path';
import { endProgram } from './end-program.mjs';
import { findStartFile } from './run-tool.mjs';

const STOP_WAIT_MS = 10_000;

/** Runs the website with next dev, which shows every saved change by itself. */
export function startFrontend({ root, port, backendUrl, log, onEnd }) {
  const folder = path.join(root, 'client');
  const program = spawn(process.execPath, [findStartFile('next', folder), 'dev', '--port', String(port)], {
    cwd: folder,
    // Only these two, and never .env itself: what this process knows can end up in a page.
    env: { ...process.env, BACKEND_URL: backendUrl, NEXT_TELEMETRY_DISABLED: '1' },
    stdio: ['ignore', 'pipe', 'pipe'],
    windowsHide: true,
  });
  let isEnding = false;
  log.follow(program);
  program.once('close', () => {
    if (!isEnding) onEnd();
  });
  return {
    async stop() {
      isEnding = true;
      await endProgram(program, () => program.kill(), STOP_WAIT_MS);
    },
  };
}

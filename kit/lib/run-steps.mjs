import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { existsSync } from 'node:fs';
import path from 'node:path';

/** Runs commands one after the other, shows what they print, and stops at the first one that fails. */
export async function runSteps(steps, cwd) {
  for (const step of steps) {
    const exitCode = await run(step, cwd);
    if (exitCode !== 0) return exitCode;
  }
  return 0;
}

/** npm is a .cmd file on Windows and would need a shell, so its JavaScript file is started instead. */
async function run([program, ...options], cwd) {
  const npmFile = path.join(path.dirname(process.execPath), `node_modules/npm/bin/${program}-cli.js`);
  const isNpm = ['npm', 'npx'].includes(program);
  const hasNpmFile = isNpm && existsSync(npmFile);
  const [file, ...start] = hasNpmFile ? [process.execPath, npmFile] : [program === 'node' ? process.execPath : program];
  // Somebody can have npm in another place. These commands are fixed texts, so the shell sees nothing from a student.
  const shell = isNpm && !hasNpmFile && process.platform === 'win32';
  const [exitCode] = await once(spawn(file, [...start, ...options], { cwd, shell, stdio: 'inherit' }), 'exit');
  return exitCode ?? 1;
}

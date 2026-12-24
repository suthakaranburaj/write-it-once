import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { existsSync } from 'node:fs';
import path from 'node:path';

/** Runs commands one after another, shows their output, and stops at the first failure. */
export async function runSteps(steps, cwd) {
  for (const step of steps) {
    const exitCode = await run(step, cwd);
    if (exitCode !== 0) return exitCode;
  }
  return 0;
}

/** On Windows npm is a .cmd file that needs a shell, so this starts its JavaScript entry point instead. */
async function run([program, ...options], cwd) {
  const npmFile = path.join(path.dirname(process.execPath), `node_modules/npm/bin/${program}-cli.js`);
  const isNpm = ['npm', 'npx'].includes(program);
  const hasNpmFile = isNpm && existsSync(npmFile);
  const [file, ...start] = hasNpmFile ? [process.execPath, npmFile] : [program === 'node' ? process.execPath : program];
  // npm may be installed somewhere else. The commands are fixed strings, so no user input reaches the shell.
  const shell = isNpm && !hasNpmFile && process.platform === 'win32';
  const [exitCode] = await once(spawn(file, [...start, ...options], { cwd, shell, stdio: 'inherit' }), 'exit');
  return exitCode ?? 1;
}

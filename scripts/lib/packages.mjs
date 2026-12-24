import { spawn } from 'node:child_process';
import { readFileSync } from 'node:fs';
import path from 'node:path';

/** Checks whether node_modules matches package-lock.json, which it may not after a pull. */
export function arePackagesInstalled(root) {
  const wanted = readPackages(path.join(root, 'package-lock.json'));
  const installed = readPackages(path.join(root, 'node_modules/.package-lock.json'));
  const entries = Object.entries(wanted);
  // Without a lockfile there is nothing to compare with.
  if (entries.length === 0) return false;
  return entries.every(([folder, { version, link, optional, devOptional, peer }]) => {
    if (link || !folder.includes('node_modules/')) return true;
    const own = installed[folder];
    // Packages for other platforms aren't installed, such as macOS binaries on Windows.
    return own ? own.version === version : Boolean(optional || devOptional || peer);
  });
}

function readPackages(file) {
  try {
    return JSON.parse(readFileSync(file, 'utf8')).packages ?? {};
  } catch {
    return {};
  }
}

/** Runs a script from server/package.json and returns its output. */
export function runServerScript(root, script) {
  // npm is a .cmd file on Windows and needs a shell. The command never contains a folder name.
  const program = spawn(`npm run --silent ${script} -w server`, { cwd: root, shell: true, windowsHide: true });
  let output = '';
  for (const stream of [program.stdout, program.stderr]) {
    stream.setEncoding('utf8').on('data', (text) => {
      output += text;
    });
  }
  return new Promise((resolve, reject) => {
    program.once('error', reject);
    program.once('close', (exitCode) => resolve({ isDone: exitCode === 0, output: output.trim() }));
  });
}

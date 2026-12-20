import { spawn } from 'node:child_process';
import { readFileSync } from 'node:fs';
import path from 'node:path';

/** Says whether node_modules holds the versions of package-lock.json, for example after a pull. */
export function arePackagesInstalled(root) {
  const wanted = readPackages(path.join(root, 'package-lock.json'));
  const installed = readPackages(path.join(root, 'node_modules/.package-lock.json'));
  const entries = Object.entries(wanted);
  // Without a list, nobody knows what belongs here.
  if (entries.length === 0) return false;
  return entries.every(([folder, { version, link, optional, devOptional, peer }]) => {
    if (link || !folder.includes('node_modules/')) return true;
    const own = installed[folder];
    // A package for another computer is left out, for example the one for a Mac on Windows.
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

/** Runs a script from server/package.json and gives its output. */
export function runServerScript(root, script) {
  // npm is a .cmd file on Windows and needs a shell. The command never holds the name of a folder.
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

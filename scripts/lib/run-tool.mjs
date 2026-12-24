import { spawn } from 'node:child_process';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { messages } from './messages.mjs';
import { readProject } from './project.mjs';

/** Runs a tool from node_modules, such as eslint, and waits for it to exit. */
export async function runTool(tool, args, { cwd = readProject().root, env } = {}) {
  return runNode([findStartFile(tool, cwd), ...args], { cwd, env });
}

/**
 * Runs a JavaScript file with Node.js and waits for it to exit. It never uses a shell, so spaces or special characters
 * in the project path can't break the command.
 */
export async function runNode(args, { cwd, env = {} }) {
  const program = spawn(process.execPath, args, {
    cwd,
    env: { ...process.env, NO_COLOR: '1', FORCE_COLOR: undefined, ...env },
    stdio: ['ignore', 'pipe', 'pipe'],
    windowsHide: true,
  });
  // `output` is both streams combined, in the order they arrived.
  const text = { output: '', stdout: '', stderr: '' };
  for (const name of ['stdout', 'stderr']) {
    program[name].setEncoding('utf8').on('data', (part) => {
      text.output += part;
      text[name] += part;
    });
  }
  return new Promise((resolve, reject) => {
    program.once('error', reject);
    program.once('close', (exitCode) => resolve({ exitCode: exitCode ?? 1, ...text }));
  });
}

/** Finds a tool's entry point. npm installs tools into the project root, or into server/ or client/. */
export function findStartFile(tool, cwd) {
  for (const folder of new Set([cwd, readProject().root])) {
    const packageFolder = path.join(folder, 'node_modules', tool);
    const bin = readBin(path.join(packageFolder, 'package.json'));
    if (bin) return path.join(packageFolder, typeof bin === 'string' ? bin : Object.values(bin)[0]);
  }
  throw new Error(messages.notInstalled(tool));
}

function readBin(file) {
  try {
    return JSON.parse(readFileSync(file, 'utf8')).bin;
  } catch {
    return null;
  }
}

import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { messages } from './messages.mjs';

/** Writes a generated file. With --check it only reports whether the file is outdated. */
export function updateWrittenFile({ root, file, content, command }) {
  const target = path.join(root, file);
  const old = existsSync(target) ? readFileSync(target, 'utf8').replaceAll('\r\n', '\n') : null;
  if (old === content) return;
  if (process.argv.includes('--check')) throw new Error(messages.outOfDate(file, command));
  mkdirSync(path.dirname(target), { recursive: true });
  writeFileSync(target, content);
}

/** Runs a script. An error is printed as one plain line, and the script exits with 1. */
export async function runScript(work) {
  try {
    await work();
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}

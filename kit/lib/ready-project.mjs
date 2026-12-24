import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { readProjectFiles } from './assemble.mjs';

const KIT_FOLDER = fileURLToPath(new URL('..', import.meta.url));
/** Lists all files of the ready project, relative to the kit's main folder. */
export const LIST_FILE = 'kit/ready-files.json';
/** The project a fresh clone starts with: what setup writes when no options are given. */
export const READY_ANSWERS = {
  ...{ name: 'My app', backend: 'express', database: 'sqlite', hasFrontend: true, hasTests: false, hasMlRules: false },
  ...{ licenceNames: [], about: '', dueDate: '' },
};
// Until setup has run, these belong to the kit. Its GitHub checks would otherwise run on the kit itself.
const OF_THE_KIT = /^(?:(?:README|AGENTS|CLAUDE)\.md|LICENSE|\.gitignore|\.github\/.*)$/;
// npm regenerates this one.
const LOCK_FILE = 'package-lock.json';
const WRITTEN_BY_TOOLS = ['client/src/types/api.ts', 'docs/helpers.md'];

/** Returns the files of the ready project with their content. */
export async function readReadyFiles() {
  const files = await readProjectFiles({ kitFolder: KIT_FOLDER, answers: READY_ANSWERS });
  return new Map([...files].filter(([file]) => !OF_THE_KIT.test(file)));
}

/**
 * Protects work the user did in the ready project before running setup. If setup would write a file unchanged, the
 * user's version goes into `files` and is kept. `lost` lists the rest, which setup would overwrite or delete. After an
 * interrupted run, `own` lists the files it had kept.
 */
export async function keepOwnWork(root, files, own) {
  const kept = [];
  const lost = [];
  for (const [file, old] of await readReadyFiles()) {
    const place = path.join(root, file);
    if (file === LOCK_FILE || !existsSync(place)) continue;
    const current = readFileSync(place);
    if (own ? !own.includes(file) : isSame(current, old)) continue;
    if (files.has(file) && isSame(files.get(file), old)) {
      files.set(file, current);
      kept.push(file);
    } else lost.push(file);
  }
  return { kept, lost };
}

const isSame = (one, other) => Buffer.from(one).equals(Buffer.from(other));

export const listReadyFiles = (files) => [...files.keys(), ...WRITTEN_BY_TOOLS].sort();

/** Returns the file list stored in a copy of the kit. */
export function readFileList(root) {
  const file = path.join(root, LIST_FILE);
  return existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : [];
}

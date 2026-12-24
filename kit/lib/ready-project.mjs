import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { readProjectFiles } from './assemble.mjs';

const KIT_FOLDER = fileURLToPath(new URL('..', import.meta.url));
/** The names of all files of the ready project, from the main folder of the kit. */
export const LIST_FILE = 'kit/ready-files.json';
/** The project that a clone starts with: what setup writes without an option. */
export const READY_ANSWERS = {
  ...{ name: 'My app', backend: 'express', database: 'sqlite', hasFrontend: true, hasTests: false, hasMlRules: false },
  ...{ licenceNames: [], about: '', dueDate: '' },
};
// Until setup has run, these are the kit's own. The checks on GitHub would also check the kit.
const OF_THE_KIT = /^(?:(?:README|AGENTS|CLAUDE)\.md|LICENSE|\.gitignore|\.github\/.*)$/;
// npm writes this again.
const LOCK_FILE = 'package-lock.json';
const WRITTEN_BY_TOOLS = ['client/src/types/api.ts', 'docs/helpers.md'];

/** Gives the files of the ready project with their content. */
export async function readReadyFiles() {
  const files = await readProjectFiles({ kitFolder: KIT_FOLDER, answers: READY_ANSWERS });
  return new Map([...files].filter(([file]) => !OF_THE_KIT.test(file)));
}

/**
 * A student can have built something in the ready project before setup. Where setup would write the same as before, the
 * file of the student goes into `files` and stays. `lost` are the others: setup would write over them or remove them.
 * After a run that broke off, `own` are the files that it kept.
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

/** Gives the names that a kit in this folder says it has. */
export function readFileList(root) {
  const file = path.join(root, LIST_FILE);
  return existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : [];
}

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
const WRITTEN_BY_TOOLS = ['client/src/types/api.ts', 'docs/helpers.md'];

/** Gives the files of the ready project with their content. */
export async function readReadyFiles() {
  const files = await readProjectFiles({ kitFolder: KIT_FOLDER, answers: READY_ANSWERS });
  return new Map([...files].filter(([file]) => !OF_THE_KIT.test(file)));
}

export const listReadyFiles = (files) => [...files.keys(), ...WRITTEN_BY_TOOLS].sort();

/** Gives the names that a kit in this folder says it has. */
export function readFileList(root) {
  const file = path.join(root, LIST_FILE);
  return existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : [];
}

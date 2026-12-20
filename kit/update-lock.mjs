// Writes the one lock file for all choices, for a new version of the kit: node kit/update-lock.mjs [--check]
// With --check it only asks npm for known holes in the file that is stored.
// Never beside a node_modules folder or with the old lock file, because then "overrides" changes nothing.
import { copyFile, mkdir, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { readProjectFiles } from './lib/assemble.mjs';
import { runSteps } from './lib/run-steps.mjs';

const KIT_FOLDER = fileURLToPath(new URL('.', import.meta.url));
const FOLDER = path.join(KIT_FOLDER, '../.try/lock');
const LOCK_FILE = path.join(KIT_FOLDER, 'base/root/package-lock.json');
const GROUPS = ['dependencies', 'devDependencies'];

const packages = {};
for (const database of ['postgresql', 'sqlite', 'mongodb']) {
  const answers = { name: 'my project', database, hasFrontend: true, licenceNames: [], about: '', dueDate: '' };
  const files = await readProjectFiles({ kitFolder: KIT_FOLDER, answers });
  for (const file of ['package.json', 'server/package.json', 'client/package.json']) {
    const content = JSON.parse(files.get(file));
    for (const group of GROUPS) content[group] = { ...packages[file]?.[group], ...content[group] };
    packages[file] = content;
  }
}

await rm(FOLDER, { recursive: true, force: true });
for (const [file, content] of Object.entries(packages)) {
  await mkdir(path.dirname(path.join(FOLDER, file)), { recursive: true });
  await writeFile(path.join(FOLDER, file), JSON.stringify(content, null, 2));
}
const audit = ['npm', 'audit', '--audit-level=high'];
if (process.argv.includes('--check')) {
  await copyFile(LOCK_FILE, path.join(FOLDER, 'package-lock.json'));
  process.exitCode = await runSteps([audit], FOLDER);
} else {
  const write = ['npm', 'install', '--package-lock-only', '--ignore-scripts', '--no-fund'];
  const exitCode = await runSteps([write, audit], FOLDER);
  if (exitCode === 0) await copyFile(path.join(FOLDER, 'package-lock.json'), LOCK_FILE);
  else console.error('The lock file stays as it was. The reason is above.');
  process.exitCode = exitCode;
}

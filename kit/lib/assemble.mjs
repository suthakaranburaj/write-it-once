import { mkdir, readFile, readdir, rm, rmdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fillTemplate } from './template.mjs';

const DATABASES = ['postgresql', 'sqlite', 'mongodb'];
const PROJECT_NAME = /^[\p{L}\p{N}][\p{L}\p{M}\p{N} ._&-]{0,59}$/u;
const SKIPPED_FILES = ['.gitkeep', 'settings.local.json'];
// The files of the last run, so that the next one removes what the parts no longer have and nothing else.
const FILE_LIST = '.run/assembled-files.json';

/**
 * Lays the parts of the kit over each other into a project folder.
 * `extraParts` are more folders to lay over it, as `{ from, to }`. Only try.mjs uses them.
 */
export async function assembleProject({ kitFolder, targetFolder, answers, extraParts = [] }) {
  checkAnswers(answers);
  const parts = [...listParts(path.join(kitFolder, 'base'), answers), ...extraParts];
  const files = await readParts(parts, describeAnswers(answers));
  addProjectFiles(files, answers);

  await removeOldFiles(targetFolder, files);
  await writeProjectFile(targetFolder, FILE_LIST, toJson([...files.keys()].sort()));
  for (const [file, content] of files) await writeProjectFile(targetFolder, file, content);
}

function checkAnswers({ name, database }) {
  if (!PROJECT_NAME.test(name)) {
    throw new Error(
      'The project name needs 1 to 60 characters: letters, digits, spaces and . _ & - and a letter or digit first.',
    );
  }
  if (!DATABASES.includes(database)) throw new Error('The database must be postgresql, sqlite or mongodb.');
}

function listParts(base, { database, hasFrontend }) {
  const databaseParts = database === 'mongodb' ? ['db-mongo'] : ['db-sql/shared', `db-sql/${database}`];
  return [
    { from: path.join(base, 'root'), to: '' },
    ...(hasFrontend ? [{ from: path.join(base, 'root-frontend'), to: '' }] : []),
    ...['app', ...databaseParts].map((part) => ({ from: path.join(base, 'express', part), to: 'server' })),
    { from: path.join(base, 'shared-cases'), to: 'server/tests/cases' },
    ...(hasFrontend
      ? [
          { from: path.join(base, 'frontend'), to: 'client' },
          { from: path.join(base, 'shared-cases'), to: 'client/tests/cases' },
        ]
      : []),
  ];
}

function describeAnswers({ name, about, dueDate, licenceNames, database, hasFrontend, hasTests, hasMlRules }) {
  const tags = [database, hasFrontend ? 'frontend' : 'no-frontend', hasTests ? 'tests' : 'no-tests'];
  if (database !== 'mongodb') tags.push('sql');
  if (hasMlRules) tags.push('ml');
  if (licenceNames.length > 0) tags.push('licence');
  return { tags, values: { name, about, dueDate, licenceNames: licenceNames.join(', ') } };
}

/** Gives every file of the project with its content. Later parts win. */
async function readParts(parts, filling) {
  const files = new Map();
  const packages = new Map();
  const settings = [];
  for (const { from, to } of parts) {
    for (const file of await listFiles(from)) {
      const content = await readFile(path.join(from, file));
      const target = path.posix.join(to, file);
      const name = path.posix.basename(file);
      if (name === 'package.part.json') mergePackage(packages, path.posix.dirname(target), JSON.parse(content));
      else if (name === 'env.part') settings.push(fillTemplate(content.toString(), filling));
      else if (name.endsWith('.template')) {
        files.set(target.slice(0, -'.template'.length), fillTemplate(content.toString(), filling));
      } else files.set(target, content);
    }
  }
  for (const [folder, content] of packages) files.set(path.posix.join(folder, 'package.json'), content);
  if (settings.length > 0) files.set('.env.example', settings.join('\n'));
  return files;
}

async function listFiles(folder) {
  const entries = await readdir(folder, { recursive: true, withFileTypes: true }).catch((error) => {
    if (error.code === 'ENOENT') return [];
    throw error;
  });
  return entries
    .filter((entry) => entry.isFile() && !SKIPPED_FILES.includes(entry.name))
    .map((entry) => path.relative(folder, path.join(entry.parentPath, entry.name)).replaceAll(path.sep, '/'))
    .sort();
}

function mergePackage(packages, folder, part) {
  const merged = { ...packages.get(folder) };
  for (const [key, value] of Object.entries(part)) {
    const isGroup = typeof value === 'object' && !Array.isArray(value);
    merged[key] = isGroup ? { ...merged[key], ...value } : value;
    if (/dependencies$/i.test(key)) merged[key] = sortByName(merged[key]);
  }
  packages.set(folder, merged);
}

function sortByName(group) {
  return Object.fromEntries(Object.entries(group).sort(([first], [second]) => (first < second ? -1 : 1)));
}

function addProjectFiles(files, { name, backend, database, hasFrontend, hasTests }) {
  const workspaces = ['server', 'client'].filter((folder) => files.has(`${folder}/package.json`));
  files.set('package.json', { name: toPackageName(name), private: true, workspaces, ...files.get('package.json') });
  files.set('kit.config.json', { name, backend, database, frontend: hasFrontend, tests: hasTests });
  for (const [file, content] of files) {
    if (!Buffer.isBuffer(content) && typeof content !== 'string') files.set(file, toJson(content));
  }
}

/** npm allows only small English letters, digits and a few signs in a package name. */
function toPackageName(name) {
  const plain = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
  return plain || 'my-project';
}

const toJson = (value) => `${JSON.stringify(value, null, 2)}\n`;

async function removeOldFiles(targetFolder, files) {
  const list = await readFile(path.join(targetFolder, FILE_LIST), 'utf8').catch(() => '[]');
  for (const file of JSON.parse(list).filter((name) => !files.has(name))) {
    await rm(path.join(targetFolder, file), { force: true });
    await removeEmptyFolders(targetFolder, path.posix.dirname(file));
  }
}

/** An empty folder can do harm: Prisma stops at a migration folder without a file. */
async function removeEmptyFolders(targetFolder, folder) {
  for (let current = folder; current !== '.'; current = path.posix.dirname(current)) {
    const isRemoved = await rmdir(path.join(targetFolder, current)).then(
      () => true,
      () => false,
    );
    if (!isRemoved) return;
  }
}

async function writeProjectFile(targetFolder, file, content) {
  const target = path.join(targetFolder, file);
  await mkdir(path.dirname(target), { recursive: true });
  await writeFile(target, content);
}

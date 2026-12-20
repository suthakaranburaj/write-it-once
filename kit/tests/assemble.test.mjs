import assert from 'node:assert/strict';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, test } from 'node:test';
import { assembleProject } from '../lib/assemble.mjs';

const answers = {
  name: 'Mess app',
  backend: 'express',
  database: 'sqlite',
  hasFrontend: false,
  hasTests: true,
  hasMlRules: false,
  licenceNames: [],
  about: 'Meals of a mess',
  dueDate: '2027-01-31',
};

let root;
let kitFolder;
let targetFolder;

/** Writes one file of a made-up kit. An object is saved as JSON. */
function writePart(file, content) {
  const target = path.join(kitFolder, 'base', file);
  mkdirSync(path.dirname(target), { recursive: true });
  writeFileSync(target, typeof content === 'string' ? content : JSON.stringify(content));
}

const inProject = (file) => path.join(targetFolder, file);
const read = (file) => readFileSync(inProject(file), 'utf8');
const readJson = (file) => JSON.parse(read(file));
const assemble = (changes = {}) => assembleProject({ kitFolder, targetFolder, answers: { ...answers, ...changes } });

beforeEach(() => {
  root = path.join(mkdtempSync(path.join(tmpdir(), 'kit-')), 'Mess Menü app');
  kitFolder = path.join(root, 'kit');
  targetFolder = path.join(root, 'project');
  writePart('express/app/package.part.json', {
    name: 'server',
    scripts: { start: 'a', types: 'a' },
    dependencies: { zod: '1' },
  });
  writePart('express/app/env.part', '# The address\nSERVER_PORT=4000\n');
  writePart('express/app/src/a.ts', 'app');
  writePart('express/app/src/title.ts.template', "export const title = '{{name}}';\n");
  writePart('express/app/.gitkeep', '');
  writePart('express/db-sql/shared/package.part.json', { scripts: { types: 'shared' }, dependencies: { prisma: '2' } });
  writePart('express/db-sql/shared/env.part', '# shared for {{name}}\n');
  writePart('express/db-sql/shared/src/a.ts', 'shared');
  writePart('express/db-sql/sqlite/package.part.json', {
    dependencies: { driver: '3' },
    devDependencies: { tool: '4' },
  });
  writePart('express/db-sql/sqlite/env.part', '[sqlite] # only sqlite\n[mongodb] # only mongodb\nDATABASE_URL=x\n');
  writePart('express/db-sql/sqlite/src/a.ts', 'sqlite');
  writePart('express/db-sql/postgresql/src/b.ts', 'postgresql');
  writePart('express/db-mongo/package.part.json', { dependencies: { mongoose: '5' } });
  writePart('express/db-mongo/src/a.ts', 'mongo');
  writePart('shared-cases/text.json', '[]');
  writePart('frontend/.gitkeep', '');
  writePart('root/.gitkeep', '');
});

afterEach(() => rmSync(path.dirname(root), { recursive: true, force: true }));

test('lays parts over each other: later parts win, packages are merged, env parts are joined in order', async () => {
  await assemble();
  const server = readJson('server/package.json');
  assert.deepEqual(server.dependencies, { driver: '3', prisma: '2', zod: '1' });
  assert.deepEqual(server.devDependencies, { tool: '4' });
  assert.deepEqual(server.scripts, { start: 'a', types: 'shared' });
  assert.equal(
    read('.env.example'),
    '# The address\nSERVER_PORT=4000\n\n# shared for Mess app\n\n# only sqlite\nDATABASE_URL=x\n',
  );
  assert.equal(read('server/src/a.ts'), 'sqlite');
  assert.equal(read('server/src/title.ts'), "export const title = 'Mess app';\n");
  assert.equal(read('server/tests/cases/text.json'), '[]');
  for (const left of [
    'server/package.part.json',
    'server/env.part',
    'server/.gitkeep',
    'server/src/title.ts.template',
    'server/src/b.ts',
  ]) {
    assert.equal(existsSync(inProject(left)), false, left);
  }
});

test('writes the root package with the folders that exist, and kit.config.json', async () => {
  await assemble();
  assert.deepEqual(readJson('package.json'), { name: 'mess-app', private: true, workspaces: ['server'] });
  assert.deepEqual(readJson('kit.config.json'), {
    name: 'Mess app',
    backend: 'express',
    database: 'sqlite',
    frontend: false,
    tests: true,
  });

  writePart('frontend/package.part.json', { name: 'client' });
  writePart('root/package.part.json', { scripts: { check: 'x' }, devDependencies: { prettier: '3' } });
  writePart('root-frontend/package.part.json', { devDependencies: { playwright: '1' } });
  await assemble({ hasFrontend: true, hasTests: false, name: 'தமிழ் நோட்ஸ்' });
  assert.deepEqual(readJson('package.json'), {
    name: 'my-project',
    private: true,
    workspaces: ['server', 'client'],
    scripts: { check: 'x' },
    devDependencies: { playwright: '1', prettier: '3' },
  });
  assert.equal(read('client/tests/cases/text.json'), '[]');
  assert.equal(readJson('kit.config.json').name, 'தமிழ் நோட்ஸ்');
  assert.equal(readJson('kit.config.json').frontend, true);
  assert.equal(readJson('kit.config.json').tests, false);
});

test('refuses a name that could break a file', async () => {
  for (const name of ['a"b', 'a$b', 'a`b', '../x', '', 'a\nb', 'x'.repeat(61)]) {
    await assert.rejects(assemble({ name }), /name/i, JSON.stringify(name));
  }
  for (const name of ['Mess app', 'தமிழ் நோட்ஸ்', 'R&D 2.0', 'x'.repeat(60)]) await assemble({ name });
});

test('mongodb uses db-mongo and nothing from db-sql', async () => {
  await assemble({ database: 'mongodb' });
  assert.equal(read('server/src/a.ts'), 'mongo');
  assert.deepEqual(readJson('server/package.json').dependencies, { mongoose: '5', zod: '1' });
  assert.doesNotMatch(read('.env.example'), /sqlite|shared/);
});

test('refuses a database it does not know', async () => {
  await assert.rejects(assemble({ database: 'mysql' }), /postgresql, sqlite or mongodb/);
});

test('a second run removes files the parts no longer have, and keeps node_modules, .env and server/data', async () => {
  writePart('express/app/src/old/gone.ts', 'old');
  await assemble();
  const kept = ['node_modules/x/index.js', '.env', 'server/data/app.db', 'server/src/my-own.ts'];
  for (const file of kept) {
    mkdirSync(path.dirname(inProject(file)), { recursive: true });
    writeFileSync(inProject(file), 'keep');
  }
  rmSync(path.join(kitFolder, 'base/express/app/src/old'), { recursive: true });
  await assemble();
  assert.equal(existsSync(inProject('server/src/old')), false);
  for (const file of kept) assert.equal(read(file), 'keep', file);
});

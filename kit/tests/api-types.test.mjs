import assert from 'node:assert/strict';
import { afterEach, before, test } from 'node:test';
import { buildTryProject, getTryFolder } from '../lib/try-project.mjs';
import { createScriptRunner } from './support/try-scripts.mjs';

const FILE = 'client/src/types/api.ts';
const OUT_OF_DATE = `${FILE} is out of date. Run: node scripts/api-types.mjs`;
const choices = { database: 'sqlite', hasFrontend: true, hasTests: true };
const targetFolder = getTryFolder(choices);
const { read, run, change, undoChanges } = createScriptRunner(targetFolder);

before(async () => assert.equal(await buildTryProject({ targetFolder, ...choices }), 0));
afterEach(undoChanges);

test('writes camelCase types from the API docs', () => {
  change(FILE, () => 'old');
  assert.deepEqual(run('api-types'), { status: 0, output: '' });
  const types = read(FILE);
  for (const text of ['createdAt: string', 'isPinned: boolean', 'isPinned?: boolean', 'nextCursor: string | null']) {
    assert.ok(types.includes(text), text);
  }
  assert.doesNotMatch(types, /created_at|is_pinned|status_code|next_cursor/);
  assert.ok(types.includes('"/api/v1/notes/{id}"'));
  assert.doesNotMatch(types, /\r/);
});

test('--check exits with 1 and prints one line when the file is out of date', () => {
  assert.deepEqual(run('api-types', '--check'), { status: 0, output: '' });
  change(FILE, (text) => text.replace('isPinned', 'isPined'));
  assert.deepEqual(run('api-types', '--check'), { status: 1, output: OUT_OF_DATE });
});

test('names an endpoint without API docs', () => {
  change('server/src/modules/notes/notes.routes.ts', (text) => `${text}\nnotesRouter.get('/extra', listNotes);\n`);
  const { status, output } = run('api-types', '--check');
  assert.equal(status, 1);
  assert.match(output, /^These endpoints are missing from the API docs: GET \/api\/v1\/notes\/extra\./);
});

test('without the frontend, writes nothing and only checks the API docs', () => {
  change('kit.config.json', (text) => text.replace('"frontend": true', '"frontend": false'));
  change(FILE, () => 'old');
  assert.deepEqual(run('api-types'), { status: 0, output: '' });
  assert.deepEqual(run('api-types', '--check'), { status: 0, output: '' });
  assert.equal(read(FILE), 'old');
});

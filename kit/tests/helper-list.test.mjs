import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { afterEach, before, test } from 'node:test';
import { buildTryProject, getTryFolder, REPOSITORY } from '../lib/try-project.mjs';
import { createScriptRunner } from './support/try-scripts.mjs';

const FILE = 'docs/helpers.md';
const choices = { database: 'sqlite', hasFrontend: true, hasTests: true };
const targetFolder = getTryFolder(choices);
const { read, run, change, undoChanges } = createScriptRunner(targetFolder);
const readLines = () => read(FILE).split('\n');

before(async () => assert.equal(await buildTryProject({ targetFolder, ...choices }), 0));
afterEach(undoChanges);

test('lists each helper on one line', () => {
  change(FILE, () => 'old');
  assert.deepEqual(run('helper-list'), { status: 0, output: '' });
  const lines = readLines();
  assert.ok(
    lines.includes(
      '- `truncate(text: string, maxLength: number): string` Shortens text without splitting a character or an emoji. `server/src/helpers/text.ts` Words: shorten, cut, preview',
    ),
  );
  assert.ok(
    lines.some((line) => line.startsWith('- `AppError.{badRequest, unauthorized, forbidden, notFound, conflict}` ')),
  );
  assert.ok(lines.some((line) => line.startsWith('- `generateCode(prefix: string, length?: number): string` ')));
  assert.ok(lines.some((line) => line.startsWith('- `retry` ') && line.includes("import { retry } from 'es-toolkit'")));
  assert.doesNotMatch(read(FILE), /\.test\.ts|database\/generated|\r/);
  assert.deepEqual(run('helper-list', '--check'), { status: 0, output: '' });
});

test('--check exits with 1 and prints one line when the list is out of date', () => {
  change('server/src/helpers/text.ts', (text) => text.replace('@words shorten,', '@words shorter,'));
  assert.deepEqual(run('helper-list', '--check'), {
    status: 1,
    output: 'docs/helpers.md is out of date. Run: node scripts/helper-list.mjs',
  });
});

test('fails when a shared function has no description or no @words', () => {
  const added = {
    noText: 'export function noText(): void {}',
    noWords: '/** Does nothing. */\nexport const noWords = (): void => {};',
    oneWord: '/**\n * Does nothing.\n * @words nothing\n */\nexport function oneWord(): void {}',
  };
  change('server/src/helpers/ids.ts', (text) => `${text}\n${Object.values(added).join('\n\n')}\n`);
  const { status, output } = run('helper-list');
  assert.equal(status, 1);
  for (const name of Object.keys(added)) assert.match(output, new RegExp(`${name} in server/src/helpers/ids\\.ts`));
  assert.match(output, /@words/);
});

test('leaves out test helpers without tests, and the frontend without a frontend', () => {
  change('kit.config.json', (text) =>
    text.replace('"frontend": true', '"frontend": false').replace('"tests": true', '"tests": false'),
  );
  change(FILE, () => 'old');
  assert.equal(run('helper-list').status, 0);
  assert.doesNotMatch(read(FILE), /client\/src|server\/tests|usehooks-ts/);
  assert.match(read(FILE), /server\/src\/helpers/);
});

test('lists every expected helper', () => {
  const expected = JSON.parse(readFileSync(path.join(REPOSITORY, 'kit/fixtures/expected-helpers.json'), 'utf8'));
  const text = read(FILE);
  const places = { backend: 'server/', frontend: 'client/', libraries: 'import ' };
  const missing = Object.entries(places).flatMap(([group, place]) =>
    expected[group].filter(
      (name) => !new RegExp(`^- \`[^\`]*(?<!\\w)${name}(?!\\w)[^\`]*\`.* \`${place}`, 'm').test(text),
    ),
  );
  assert.deepEqual(missing, []);
});

test('lists only library functions that the installed package really has', () => {
  change('scripts/lib/library-helpers.json', (text) => text.replace('"retry"', '"retryForever"'));
  const { status, output } = run('helper-list');
  assert.equal(status, 1);
  assert.match(output, /es-toolkit doesn't export retryForever/);
});

// Every code rule has an example that violates it. The first line of each file names the rule that has to report it.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { cpSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import path from 'node:path';
import { after, before, test } from 'node:test';
import { buildTryProject, getTryFolder, REPOSITORY } from '../lib/try-project.mjs';

const EXAMPLES = path.join(REPOSITORY, 'kit/bad-examples');
const FIRST_LINE = /^\/\/ expect: (.+)\n/;
const choices = { database: 'sqlite', hasFrontend: true, hasTests: true };
const project = getTryFolder(choices);

const files = readdirSync(EXAMPLES, { recursive: true, withFileTypes: true })
  .filter((entry) => entry.isFile())
  .map((entry) => path.relative(EXAMPLES, path.join(entry.parentPath, entry.name)).replaceAll(path.sep, '/'));
const expected = Object.fromEntries(
  files.map((file) => {
    const [, names] = FIRST_LINE.exec(readFileSync(path.join(EXAMPLES, file), 'utf8')) ?? [];
    return [file, names?.split(', ') ?? []];
  }),
);
const isForCompiler = (file) => expected[file].some((name) => name.startsWith('TS'));

function removeExamples() {
  for (const file of files) rmSync(path.join(project, file), { force: true });
  for (const side of ['server/src/bad', 'server/src/modules/bad', 'client/src/bad', 'client/src/components']) {
    rmSync(path.join(project, side), { recursive: true, force: true });
  }
}

before(async () => {
  assert.equal(await buildTryProject({ targetFolder: project, ...choices }), 0);
  cpSync(EXAMPLES, project, { recursive: true });
});
after(removeExamples);

/** Runs a tool of the project and returns its output. */
function run(file, ...options) {
  const { stdout, stderr } = spawnSync(process.execPath, [path.join(project, 'node_modules', file), ...options], {
    cwd: project,
    encoding: 'utf8',
    maxBuffer: 50_000_000,
  });
  assert.equal(stderr, '');
  return stdout;
}

test('ESLint reports every bad example, and nothing else in it', () => {
  const forEslint = files.filter((file) => !isForCompiler(file));
  const found = JSON.parse(run('eslint/bin/eslint.js', '-f', 'json', ...forEslint)).map(({ filePath, messages }) => [
    path.relative(project, filePath).replaceAll(path.sep, '/'),
    [
      ...new Set(
        messages.map(
          ({ ruleId, message }) =>
            ruleId ?? (/^Unused eslint-disable/.test(message) ? 'unused disable comment' : message),
        ),
      ),
    ].sort(),
  ]);
  assert.ok(forEslint.length > 55);
  assert.deepEqual(Object.fromEntries(found), Object.fromEntries(forEslint.map((file) => [file, expected[file]])));
});

test('the TypeScript compiler reports the others', () => {
  const found = {};
  for (const side of ['server', 'client']) {
    for (const [, file, code] of run('typescript/bin/tsc', '-p', side, '--incremental', 'false').matchAll(
      /^(\S+)\(\d+,\d+\): error (TS\d+)/gm,
    )) {
      if (file in expected && isForCompiler(file)) found[file] = [...new Set([...(found[file] ?? []), code])];
    }
  }
  const forCompiler = files.filter(isForCompiler);
  assert.ok(forCompiler.length > 4);
  assert.deepEqual(found, Object.fromEntries(forCompiler.map((file) => [file, expected[file]])));
});

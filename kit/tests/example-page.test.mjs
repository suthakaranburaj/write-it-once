// Tests the page that the frontend skill takes its examples from. It only becomes part of a project here.
import assert from 'node:assert/strict';
import { cpSync, rmSync } from 'node:fs';
import path from 'node:path';
import { after, before, test } from 'node:test';
import { runSteps } from '../lib/run-steps.mjs';
import { buildTryProject, getTryFolder, REPOSITORY } from '../lib/try-project.mjs';

const choices = { database: 'sqlite', hasFrontend: true, hasTests: true };
const project = getTryFolder(choices);
const examples = path.join(REPOSITORY, 'kit/fixtures/examples');

before(async () => {
  assert.equal(await buildTryProject({ targetFolder: project, ...choices }), 0);
});
after(() => {
  rmSync(path.join(project, 'client/src/components'), { recursive: true });
  cpSync(path.join(REPOSITORY, 'kit/base/frontend/src/messages'), path.join(project, 'client/src/messages'), {
    recursive: true,
  });
});

test('notes-page.tsx passes eslint and tsc inside a project', async () => {
  const page = 'client/src/components/features/notes/notes-page.tsx';
  cpSync(path.join(examples, 'notes-page.tsx'), path.join(project, page));
  cpSync(path.join(examples, 'notes.messages.ts'), path.join(project, 'client/src/messages/notes.messages.ts'));
  const bin = (tool, file) => path.join(project, 'node_modules', tool, file);
  const steps = [
    // check.mjs does the same. Otherwise pages from an earlier run would still count.
    ['node', bin('next', 'dist/bin/next'), 'typegen', 'client'],
    ['node', bin('typescript', 'bin/tsc'), '-p', 'client', '--noEmit'],
    ['node', bin('eslint', 'bin/eslint.js'), '--max-warnings', '0', page],
    ['node', bin('prettier', 'bin/prettier.cjs'), '--check', page],
  ];
  assert.equal(await runSteps(steps, project), 0);
});

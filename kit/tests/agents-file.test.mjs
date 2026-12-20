import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { before, test } from 'node:test';
import { REPOSITORY } from '../lib/try-project.mjs';
import { ALL_CHOICES, describeChoice, layOut } from './support/all-choices.mjs';
import { createNameChecker } from './support/named-things.mjs';

const readAgentsFile = (folder) => readFileSync(path.join(folder, 'AGENTS.md'), 'utf8');
const countLines = (text) => text.trimEnd().split('\n').length;
const projects = new Map();
const WRITTEN_IN_THE_NEXT_TASKS = [
  'backend-standards',
  'frontend-standards',
  'database',
  '.agents/skills/backend-standards/login.md',
  'run-and-see',
  'new-feature',
  'check-my-work',
  'handoff',
  '.agents/skills/new-feature/tests.md',
];

before(async () => {
  for (const choice of ALL_CHOICES) projects.set(choice, await layOut(choice));
});

for (const choice of ALL_CHOICES) {
  test(`${describeChoice(choice)}: at most 60 lines and 900 tokens`, () => {
    const text = readAgentsFile(projects.get(choice));
    assert.ok(countLines(text) <= 60, `${countLines(text)} lines`);
    assert.ok(text.length / 4 <= 900, `${text.length / 4} tokens`);
    assert.doesNotMatch(text, /^\[|\{\{/m);
  });

  test(`${describeChoice(choice)}: every path, command and skill it names exists in that project`, () => {
    const { findUnknown } = createNameChecker(projects.get(choice));
    const known = ['--no-verify', '.md', ...WRITTEN_IN_THE_NEXT_TASKS];
    assert.deepEqual(findUnknown(readAgentsFile(projects.get(choice)), { known }), []);
  });
}

test('has the direct orders for each folder', () => {
  const text = readAgentsFile(projects.get(ALL_CHOICES[0]));
  for (const order of [
    'Before you change a file in `server/`, read `backend-standards`.',
    'Before you change a file in `client/`, read `frontend-standards`.',
    'Before you change a table, an index, a query or a migration, read `database`.',
  ]) {
    assert.ok(text.includes(order), order);
  }
  const mongodb = readAgentsFile(projects.get(ALL_CHOICES.at(-1)));
  assert.ok(mongodb.includes('Before you change a collection, an index or a query, read `database`.'));
  assert.doesNotMatch(mongodb, /client|page|frontend|website/i);
});

test('has the rules about packs, tests, notes files and small commits', () => {
  const text = readAgentsFile(projects.get(ALL_CHOICES[0]));
  for (const rule of [
    /`tests` setting in `kit\.config\.json` wins over every skill/,
    /One change per commit\. Comments say why, not what/,
    /Don't create notes, summaries or other `\.md` files unless the user asks or a rule or skill here says so/,
    /superpowers/,
  ]) {
    assert.match(text, rule);
  }
});

test('the parts come in the planned order', () => {
  const titles = readAgentsFile(projects.get(ALL_CHOICES[0])).match(/^#+ .*$/gm);
  assert.deepEqual(titles, [
    '# Try project',
    '## Before you write code',
    '## Where things go',
    '## Commands',
    '## Who does what',
    '## Never',
  ]);
});

test('CLAUDE.md is the one line @AGENTS.md', () => {
  for (const folder of [REPOSITORY, ...projects.values()]) {
    assert.equal(readFileSync(path.join(folder, 'CLAUDE.md'), 'utf8'), '@AGENTS.md\n');
  }
});

test('before setup, the rules are at most 10 lines and lead to setup', () => {
  const text = readAgentsFile(REPOSITORY);
  assert.ok(countLines(text) <= 10, `${countLines(text)} lines`);
  assert.match(text, /`setup`/);
  assert.match(text, /\.env/);
  assert.match(text, /working on the kit itself/);
});

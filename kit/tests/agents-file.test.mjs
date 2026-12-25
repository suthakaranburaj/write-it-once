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
    const known = ['--no-verify', '.md'];
    assert.deepEqual(findUnknown(readAgentsFile(projects.get(choice)), { known }), []);
  });
}

for (const choice of ALL_CHOICES) {
  test(`${describeChoice(choice)}: the README has at most 120 lines, and every path and command in it exists`, () => {
    const project = projects.get(choice);
    const text = readFileSync(path.join(project, 'README.md'), 'utf8');
    assert.ok(countLines(text) <= 120, `${countLines(text)} lines`);
    assert.doesNotMatch(text, /^\[|\{\{|\n\n\n/m);
    const known = ['Ctrl+C', 'DATABASE_URL=', 'postgresql://', 'mongodb+srv://', 'mongodb.net/', 'mongodb.net/notes'];
    const others = ['http://<IP address of your PC>:3000', 'feat: add study groups', 'LICENSE', 'server/data/'];
    // The section on skill packs has its own tests.
    const ownText = text.replace(/^## Skill packs$[^]*?(?=^## )/m, '');
    assert.notEqual(ownText, text);
    assert.deepEqual(createNameChecker(project).findUnknown(ownText, { known: [...known, ...others] }), []);
  });
}

test('has a direct rule for each folder', () => {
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

test('has the rules on packs, tests, extra notes and small commits', () => {
  const text = readAgentsFile(projects.get(ALL_CHOICES[0]));
  for (const rule of [
    /`tests` setting in `kit\.config\.json` wins over every skill/,
    /One change per commit\. Comments say why, not what/,
    /passed for a finished step, offer to commit it/,
    /A rule that both need, such as a pass mark, lives only on the server/,
    /Don't create notes, summaries or other `\.md` files unless the user asks or a rule or skill here says so/,
    /superpowers/,
    /Before you plan or write code, read the skill ponytail/,
    /Before you call a feature done, let ponytail review it/,
  ]) {
    assert.match(text, rule);
  }
});

test('the sections are in the planned order', () => {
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

test('CLAUDE.md contains only @AGENTS.md', () => {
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

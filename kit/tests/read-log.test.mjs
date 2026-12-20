import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { readLog } from '../trials/read-log.mjs';

const readFixture = (name) => readFileSync(new URL(`../fixtures/logs/${name}`, import.meta.url), 'utf8');

test('reads what Claude Code loaded, opened, changed and used', () => {
  assert.deepEqual(readLog(readFixture('claude.jsonl'), 'claude'), {
    model: 'made-up-model',
    skills: ['backend-standards', 'new-feature'],
    plugins: ['made-up-pack'],
    agents: ['code-reviewer'],
    openedSkills: ['backend-standards', 'database'],
    changedFiles: ['server/src/app.ts'],
    commands: ['node scripts/check.mjs'],
    denied: ['Bash'],
    tokens: { input: 110, output: 22, cacheRead: 330 },
    isFinished: true,
    answer: 'Second answer.',
  });
});

test('a run that broke off is not finished', () => {
  const [start, ...rest] = readFixture('claude.jsonl').split('\n');
  const cutOff = [start, rest[0], rest[1].slice(0, 40)].join('\n');
  const { isFinished, openedSkills } = readLog(cutOff, 'claude');
  assert.equal(isFinished, false);
  assert.deepEqual(openedSkills, ['backend-standards']);
});

test('reads the same from OpenCode 1', () => {
  assert.deepEqual(readLog(readFixture('opencode-1.jsonl'), 'opencode'), {
    // OpenCode doesn't write down what it has loaded.
    ...{ model: '', skills: [], plugins: [], agents: [] },
    openedSkills: ['database'],
    changedFiles: ['C:\\trial\\server\\src\\app.ts'],
    commands: ['node scripts/check.mjs'],
    denied: ['read'],
    tokens: { input: 111, output: 27, cacheRead: 303 },
    isFinished: true,
    answer: 'Done.',
  });
});

test('reads other names from OpenCode 2, and sees that the last step is missing', () => {
  const { openedSkills, changedFiles, commands, denied, isFinished } = readLog(
    readFixture('opencode-2.jsonl'),
    'opencode',
  );
  assert.deepEqual(openedSkills, ['database']);
  assert.deepEqual(changedFiles, ['server/src/app.ts']);
  assert.deepEqual(commands, ['node scripts/check.mjs']);
  assert.deepEqual(denied, ['read']);
  assert.equal(isFinished, false);
});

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
    startedAgents: 1,
    // The total for the whole session, including the reviewer and a smaller model.
    tokens: { input: 124, output: 33, cacheRead: 430 },
    isFinished: true,
    answer: 'Second answer.',
  });
});

test('an interrupted run does not count as finished', () => {
  const [start, ...rest] = readFixture('claude.jsonl').split('\n');
  const cutOff = [start, rest[0], rest[1].slice(0, 40)].join('\n');
  const { isFinished, openedSkills } = readLog(cutOff, 'claude');
  assert.equal(isFinished, false);
  assert.deepEqual(openedSkills, ['backend-standards']);
});

test('a run whose first answer was an error does not count as finished', () => {
  const log = readFixture('claude.jsonl').replace('"is_error":false', '"is_error":true');
  assert.equal(readLog(log, 'claude').isFinished, false);
});

test('reads the same from OpenCode 1', () => {
  assert.deepEqual(readLog(readFixture('opencode-1.jsonl'), 'opencode'), {
    // OpenCode doesn't log what it has loaded.
    ...{ model: '', skills: [], plugins: [], agents: [] },
    openedSkills: ['database'],
    changedFiles: ['C:\\trial\\server\\src\\app.ts'],
    commands: ['node scripts/check.mjs'],
    denied: ['read'],
    startedAgents: 1,
    tokens: { input: 111, output: 27, cacheRead: 303 },
    isFinished: true,
    answer: 'Done.',
  });
});

test('reads the different names in OpenCode 2, and notices that the last step is missing', () => {
  const { openedSkills, changedFiles, commands, denied, startedAgents, isFinished } = readLog(
    readFixture('opencode-2.jsonl'),
    'opencode',
  );
  assert.deepEqual(openedSkills, ['database']);
  assert.deepEqual(changedFiles, ['server/src/app.ts']);
  assert.deepEqual(commands, ['node scripts/check.mjs']);
  assert.deepEqual(denied, ['read']);
  assert.equal(startedAgents, 1);
  assert.equal(isFinished, false);
});

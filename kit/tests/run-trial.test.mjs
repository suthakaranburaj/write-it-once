import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const RUNNER = fileURLToPath(new URL('../trials/run.mjs', import.meta.url));
// Stands in for the AI tool. It writes down what it was asked, and says nothing more when the prompt is "break off".
const FAKE_TOOL = `
import { appendFileSync, readFileSync } from 'node:fs';
const prompt = readFileSync(0, 'utf8');
appendFileSync('asked.txt', prompt + '|');
const say = (line) => console.log(JSON.stringify(line));
say({ type: 'system', subtype: 'init', ...(prompt === 'no session' ? {} : { session_id: 's-1' }) });
if (prompt !== 'break off') say({ type: 'result', subtype: 'success', is_error: false, result: prompt, usage: {} });
`;

function runTrial(t, prompts) {
  const folder = mkdtempSync(path.join(tmpdir(), 'kit-trial-'));
  t.after(() => rmSync(folder, { recursive: true, force: true }));
  const write = (name, text) => writeFileSync(path.join(folder, name), text, { mode: 0o755 });
  write('fake-tool.mjs', FAKE_TOOL);
  write('npx.cmd', '@node "%~dp0fake-tool.mjs"\r\n');
  write('npx', '#!/bin/sh\nexec node "$(dirname "$0")/fake-tool.mjs"\n');
  write('prompts.md', `# Made-up prompts\n\n## one\n\n${prompts.join('\n---\n')}\n`);
  const { PATH, Path, ...others } = process.env;
  const env = { ...others, PATH: [folder, PATH ?? Path].join(path.delimiter), HOME: folder, USERPROFILE: folder };
  const options = ['--tool', 'claude', '--folder', folder, '--part', 'one', '--name', 'made-up'];
  const { stderr } = spawnSync('node', [RUNNER, ...options, '--prompts', path.join(folder, 'prompts.md')], {
    env,
    encoding: 'utf8',
  });
  const summary = JSON.parse(readFileSync(path.join(folder, 'kit-trials/logs/made-up.json'), 'utf8'));
  return { summary, stderr, asked: readFileSync(path.join(folder, 'asked.txt'), 'utf8') };
}

test('asks one prompt after the other', (t) => {
  const { summary, asked } = runTrial(t, ['first', 'second']);
  assert.equal(asked, 'first|second|');
  assert.equal(summary.isFinished, true);
  assert.equal(summary.answer, 'second');
});

test('stops after a prompt that broke off, and does not call the run finished', (t) => {
  const { summary, asked, stderr } = runTrial(t, ['break off', 'second']);
  assert.equal(asked, 'break off|');
  assert.equal(summary.isFinished, false);
  assert.match(stderr, /Prompt 1 of 2 broke off/);
});

test('does not go on in a new chat when the tool names no session', (t) => {
  const { summary, asked } = runTrial(t, ['no session', 'second']);
  assert.equal(asked, 'no session|');
  assert.equal(summary.isFinished, false);
});

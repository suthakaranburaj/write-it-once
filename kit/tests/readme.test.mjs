import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { nextSteps } from '../lib/next-steps.mjs';
import { readAnswers } from '../lib/read-answers.mjs';
import { setupMessages } from '../lib/setup-messages.mjs';
import { REPOSITORY } from '../lib/try-project.mjs';
import { ALL_CHOICES, layOut } from './support/all-choices.mjs';
import { createNameChecker } from './support/named-things.mjs';

const readText = (file) => readFileSync(path.join(REPOSITORY, file), 'utf8');
const README = readText('README.md');
const SETUP_COMMAND = 'node kit/setup.mjs --database mongodb --frontend no --tests yes';
// Names of other programs and websites, and examples.
const OTHER_WORDS = [
  SETUP_COMMAND,
  ...['Path', 'C:\\Users\\you\\node', '&', '%', 'setup', 'ml-standards', 'DISABLE_TELEMETRY', 'CHECKPOINT_DISABLE'],
  ...['npm audit', 'npx skills', 'npx skills@1.11.0 remove', '/plugin remove ponytail', 'notes', '<tool>', 'plugins'],
];

test('every command and file it names exists', async () => {
  const everything = createNameChecker(await layOut(ALL_CHOICES[0]));
  const kit = createNameChecker(REPOSITORY);
  // The part about the packs is written from packs.json and has its own tests.
  const text = README.replace(/<!-- packs -->[^]*<!-- \/packs -->/, '');
  const [inKit, inProject] = [kit, everything].map((one) => one.findUnknown(text, { known: OTHER_WORDS }));
  assert.deepEqual(
    inKit.filter((name) => inProject.includes(name)),
    [],
  );
});

test('the commands for other projects name skills of the kit that fit their label', () => {
  const groups = [...README.matchAll(/--skill ([\w -]+?) --copy/g)].map(([, names]) => names.split(' '));
  assert.deepEqual(groups, [
    ['quiz-me', 'handoff', 'project-report', 'check-my-work', 'database', 'ml-standards'],
    ['run-and-see'],
    ['new-feature', 'backend-standards', 'frontend-standards'],
  ]);
  for (const name of groups.flat()) assert.ok(existsSync(path.join(REPOSITORY, '.agents/skills', name)), name);
});

test('the pack table is the same as packs.json', () => {
  const { status, stderr } = spawnSync(process.execPath, ['kit/update-readme.mjs', '--check'], {
    cwd: REPOSITORY,
    encoding: 'utf8',
  });
  assert.equal(status, 0, stderr);
});

test('every tool and test without a result says "not tested"', () => {
  const [, table] = /^## Which AI tools were tested$[^]*?\n((?:\|.*\n)+)/m.exec(README);
  const rows = table.trim().split('\n').slice(2);
  assert.equal(rows.length, 6);
  for (const row of rows) {
    const [, , , version, ...results] = row.split('|').map((cell) => cell.trim());
    for (const result of results.slice(0, -1)) {
      // A result has a date and a version, so that everybody sees how old it is.
      assert.match(result, /^(?:not tested|(?:works|partly|fails)\b.* 20\d\d-\d\d-\d\d.*)$/);
      if (result !== 'not tested') assert.notEqual(version, '-');
    }
  }
  assert.match(README, /A real measurement in Claude Code: (?:not tested|about [\d,]+ tokens)/);
});

test('the first steps are clone, open and setup, and there is a way without an AI tool', () => {
  const [, part] = /^## Start here$([^]*?)^## /m.exec(README);
  assert.match(part, /git clone https:\/\/github\.com\/suthakaranburaj\/write-it-once\.git my-app\n/);
  assert.match(part, /\*\*Type `setup`\.\*\*/);
  assert.match(part, /Without an AI tool[^]*`node kit\/setup\.mjs`[^]*`node scripts\/start\.mjs`/);
  assert.deepEqual(readAnswers(SETUP_COMMAND.split(' ').slice(2)).problems, []);
});

test('has no promise words', () => {
  const words = /all industry standards|100 ?%|guarantee|bug-free|secure by default|coming soon|production[- ]ready/i;
  assert.doesNotMatch(README, words);
});

test('says where to report a problem, and that no answer is promised', () => {
  const [, part] = /^## Questions and problems$([^]*?)^## /m.exec(README);
  for (const words of [/Issues/, /Report a vulnerability/, /no answer is promised/, /\.env/, /doesn't change/]) {
    assert.match(part, words);
  }
});

test('no text in the kit names FastAPI', () => {
  const listFiles = (folder) =>
    readdirSync(path.join(REPOSITORY, folder), { recursive: true, withFileTypes: true })
      .filter((entry) => entry.isFile() && entry.name !== 'package-lock.json')
      .map((entry) => path.relative(REPOSITORY, path.join(entry.parentPath, entry.name)));
  const files = ['README.md', 'AGENTS.md', ...['.agents', 'docs', 'kit/base', 'kit/lib', 'scripts'].flatMap(listFiles)];
  assert.deepEqual(
    files.filter((file) => /fast-?api/i.test(readText(file))),
    [],
  );
  const printed = JSON.stringify([
    ...Object.values(setupMessages).map(String),
    ...nextSteps({ answers: { hasFrontend: true, database: 'postgresql' }, emptySettings: [] }),
  ]);
  assert.doesNotMatch(printed, /fastapi/i);
});

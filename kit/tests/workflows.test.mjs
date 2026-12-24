// Checks the GitHub files as text. They run for real in parts of kit.yml and in every project on GitHub.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { before, test } from 'node:test';
import { findBadMessages } from '../../scripts/lib/check-commits.mjs';
import { REPOSITORY } from '../lib/try-project.mjs';
import { ALL_CHOICES, layOut } from './support/all-choices.mjs';

const KIT_FILE = '.github/workflows/kit.yml';
const PROJECT_FILE = '.github/workflows/check.yml';
const projects = new Map();
before(async () => {
  for (const choice of ALL_CHOICES) projects.set(choice, await layOut(choice));
});

const readKit = () => readFileSync(path.join(REPOSITORY, KIT_FILE), 'utf8');
const readProject = (wanted, file = PROJECT_FILE) => {
  const choice = ALL_CHOICES.find((one) => Object.entries(wanted).every(([name, value]) => one[name] === value));
  return readFileSync(path.join(projects.get(choice), file), 'utf8');
};
const readAll = () => [[KIT_FILE, readKit()], ...ALL_CHOICES.map((choice) => [PROJECT_FILE, readProject(choice)])];

test('every workflow: read-only permissions at the top, actions pinned to a commit, no pull_request_target, no secrets', () => {
  for (const [file, text] of readAll()) {
    assert.match(text, /^permissions:\n  contents: read\n\njobs:$/m, file);
    assert.equal(text.match(/permissions:/g).length, 1, file);
    const actions = [...text.matchAll(/uses: (.*)/g)].map(([, action]) => action);
    assert.ok(actions.length >= 2);
    for (const action of actions) assert.match(action, /^actions\/[\w-]+@[0-9a-f]{40} # v\d+\.\d+\.\d+$/);
    assert.doesNotMatch(text, /pull_request_target|secrets\.|write-all|\{\{ *github\.(?:event\.|head_ref)/);
    assert.doesNotMatch(text, /^\[|\t/m);
  }
});

test('the project workflow has only the parts that were chosen', () => {
  const postgresql = readProject({ database: 'postgresql', hasFrontend: true });
  assert.match(postgresql, /image: postgres:/);
  assert.match(postgresql, /npx playwright test/);
  assert.doesNotMatch(postgresql, /mongo/i);
  const sqlite = readProject({ database: 'sqlite', hasFrontend: false });
  assert.match(sqlite, /start\.mjs --test-db/);
  assert.doesNotMatch(sqlite, /services:|DATABASE_URL|playwright|mongo/i);
  const mongodb = readProject({ database: 'mongodb', hasFrontend: false });
  assert.match(mongodb, /--replSet/);
  assert.doesNotMatch(mongodb, /postgres|playwright|--test-db/i);
});

test('the project workflow fetches the full history, and installs from the lockfile', () => {
  for (const choice of ALL_CHOICES) {
    const text = readProject(choice);
    const order = ['fetch-depth: 0', 'node-version-file: .nvmrc', 'npm ci', 'scripts/check.mjs', 'npm audit'];
    const places = order.map((part) => text.indexOf(part));
    assert.ok(
      places.every((place, index) => place > (places[index - 1] ?? 0)),
      places.join(),
    );
    // Known vulnerabilities only produce a warning, because an outdated package isn't the fault of the current change.
    assert.match(text, /npm audit --audit-level=high \|\| echo/);
  }
});

test('the project workflow reads the tests setting when it runs', () => {
  const withTests = readProject({ database: 'sqlite', hasFrontend: true, hasTests: true });
  const withoutTests = readProject({ database: 'sqlite', hasFrontend: true, hasTests: false });
  assert.equal(withTests, withoutTests);
  assert.match(withTests, /kit\.config\.json'\)\.tests/);
  const steps = withTests.split(/^ {6}- /m);
  for (const part of ['--test-db', 'playwright test']) {
    assert.match(
      steps.find((step) => step.includes(part)),
      /if: steps\.kit\.outputs\.tests == 'true'/,
    );
  }
});

test('dependency updates have a commit message that the check accepts', () => {
  const text = readProject({ database: 'sqlite' }, '.github/dependabot.yml');
  assert.equal(text.match(/prefix: build$/gm).length, 2);
  assert.deepEqual(findBadMessages(['1a2b3c4 build: bump next from 16.5.3 to 16.5.4 in the small-updates group']), []);
});

test('the pull request template has five boxes', () => {
  assert.equal(readProject({}, '.github/pull_request_template.md').match(/^- \[ \] /gm).length, 5);
});

test('kit.yml has the 13 cases on Linux, case 5 also on Windows and a Mac, and a monthly run', () => {
  const text = readKit();
  assert.match(text, /case: \[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13\]/);
  assert.match(text, /- system: windows-latest\n +case: 5\n/);
  assert.match(text, /runs-on: macos-latest[^]*test-setup\.mjs --case 5\n/);
  assert.match(text, /- cron: '23 3 1 \* \*'/);
  assert.match(text, /workflow_dispatch:/);
});

test("kit.yml runs the kit's own tests after each push", () => {
  const [, job] = /^ {2}tests:\n([^]*?)^ {2}\w+:$/m.exec(readKit()) ?? [];
  assert.match(job ?? '', /- run: npm test --prefix kit\n/);
  assert.doesNotMatch(job, /event_name/);
});

test('kit.yml runs setup with unsupported Node.js versions', () => {
  assert.match(readKit(), /node: \[20, 23\][^]*This project needs Node\.js[^]*git status --porcelain/);
});

test('kit.yml runs case 5 with the oldest supported Node.js version, and with 24', () => {
  const [, oldest] = /"node": ">=([\d.]+)"/.exec(readFileSync(path.join(REPOSITORY, 'kit/package.json'), 'utf8'));
  assert.match(readKit(), new RegExp(`node: \\['${oldest}', 24\\][^]*node-version: \\$[^]*--case 5\\n`));
});

test("every job of kit.yml runs only in the kit's own repository", () => {
  const jobs = readKit()
    .split(/^jobs:$/m)[1]
    .split(/^ {2}(?=\w+:$)/m)
    .slice(1);
  assert.equal(jobs.length, 6);
  for (const job of jobs) assert.match(job, /^ {4}if: github\.repository == '[\w-]+\/write-it-once'/m);
  for (const job of jobs.slice(2)) {
    assert.match(job, /\(github\.event_name == 'schedule' \|\| github\.event_name == 'workflow_dispatch'\)/);
  }
});

test('the maintainer page has at most 30 lines', () => {
  const text = readFileSync(path.join(REPOSITORY, 'kit/README.md'), 'utf8');
  assert.ok(text.trimEnd().split('\n').length <= 30);
  assert.match(text, /60 days/);
});

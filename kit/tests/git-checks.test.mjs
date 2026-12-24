// Makes real commits, with the Git hooks of the project.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, rmSync } from 'node:fs';
import path from 'node:path';
import { after, afterEach, before, test } from 'node:test';
import { buildTryProject, REPOSITORY } from '../lib/try-project.mjs';
import { createRepository } from './support/git-project.mjs';
import { createScriptRunner } from './support/try-scripts.mjs';

const targetFolder = path.join(REPOSITORY, '.try', 'Mess Menü app (1)');
const { read, run, change, undoChanges } = createScriptRunner(targetFolder);
const { git, ...repository } = createRepository(targetFolder);
const LETTERS = 'aB3dE5fG7hJ9kL2mN4pQ6rS8tU0vW1xY';
const makeText = (length) => LETTERS.repeat(9).slice(0, length);
// Put together here, so that no complete secret is in a file of the kit.
const SECRETS = {
  'openai-old': ['sk-', makeText(20), 'T3Blbk', 'FJ', makeText(20)],
  'openai-project': ['sk-', 'proj-', makeText(58), 'T3Blbk', 'FJ', makeText(58)],
  anthropic: ['sk-', 'ant-api03-', makeText(93), 'AA'],
  google: ['AI', 'za', makeText(35)],
  postgresql: ['postgres', 'ql://asha:', makeText(14), '@db.example.com:5432/notes'],
  mongodb: ['mongodb', '+srv://asha:', makeText(14), '@cluster0.example.mongodb.net/notes'],
};

let firstCommit;

before(async () => {
  const choices = { database: 'sqlite', hasFrontend: true, hasTests: true, name: 'Mess Menü app' };
  assert.equal(await buildTryProject({ targetFolder, ...choices }), 0);
  repository.start();
  // npm runs this after each install.
  run('lib/after-install');
  // On Linux and a Mac it marks the checks as programs. Each test goes back to this commit, so it needs the marks too.
  git('commit', '--quiet', '--no-verify', '--all', '--amend', '--no-edit');
  firstCommit = git('rev-parse', 'HEAD').output.trim();
});
afterEach(() => {
  git('switch', '--quiet', '--discard-changes', 'main');
  git('reset', '--quiet', '--hard', firstCommit);
  undoChanges();
  repository.removeAdded();
});
after(() => repository.remove());

const countCommits = () => Number(git('rev-list', '--count', 'HEAD').output);
function commit(files, message = 'feat: try something') {
  git('add', '--force', '--', ...files);
  const before = countCommits();
  const { status, output } = git('commit', `--message=${message}`);
  assert.equal(status === 0, countCommits() === before + 1, output);
  return { isDone: status === 0, output };
}

test('after-install turns the Git checks on, but only in a repository of its own', () => {
  assert.equal(git('config', 'core.hooksPath').output.trim(), '.githooks');
  // npm ran it before this project had a repository. The one above, of the kit itself, has to stay as it is.
  const { stdout } = spawnSync('git', ['config', '--local', 'core.hooksPath'], { cwd: REPOSITORY, encoding: 'utf8' });
  assert.equal(stdout, '');
  assert.match(git('ls-files', '--stage', '.githooks').output, /commit-msg[^]*pre-commit/);
});

for (const [name, pieces] of Object.entries(SECRETS)) {
  test(`stops a commit with a made-up ${name} secret and does not print it`, () => {
    const secret = pieces.join('');
    repository.add('docs/address.txt', `the key is ${secret}\n`);
    const { isDone, output } = commit(['docs/address.txt']);
    assert.equal(isDone, false, output);
    assert.match(output, /docs\/address\.txt:1/);
    assert.ok(!output.includes(makeText(14)), output);
  });
}

test('finds a secret that is in the commit, but no longer in the file', () => {
  repository.add('docs/address.txt', `${SECRETS.postgresql.join('')}\n`);
  git('add', '--', 'docs/address.txt');
  repository.add('docs/address.txt', 'nothing here\n');
  const { status, output } = git('commit', '--message=feat: try something');
  assert.notEqual(status, 0, output);
  assert.match(output, /docs\/address\.txt:1/);
  assert.equal(existsSync(path.join(targetFolder, '.run/staged')), false);
});

test('stops a commit of .env and of .env.local, and passes .env.example', () => {
  repository.add('client/.env.local', 'A=1\n');
  for (const file of ['.env', 'client/.env.local']) {
    const { isDone, output } = commit([file]);
    assert.equal(isDone, false, output);
    assert.ok(output.includes(`git rm --cached "${file}"`), output);
    git('rm', '--cached', '--quiet', file);
  }
  change('.env.example', (text) => `${text}# A new one.\nNEW_ONE=\n`);
  assert.ok(commit(['.env.example']).isDone);
});

test('stops "update stuff" and shows an example of a good message', () => {
  repository.add('docs/a.md', '# A\n');
  const { isDone, output } = commit(['docs/a.md'], 'update stuff');
  assert.equal(isDone, false);
  assert.match(output, /update stuff/);
  assert.match(output, /feat: /);
  for (const [index, message] of ['fix(notes): keep the order', 'feat!: new address', 'docs: say more'].entries()) {
    repository.add(`docs/${index}.md`, '# A\n');
    const result = commit([`docs/${index}.md`], message);
    assert.ok(result.isDone, result.output);
  }
});

test('passes a merge and a revert with the text that Git writes', () => {
  repository.add('docs/b.md', '# B\n');
  git('switch', '--quiet', '--create', 'side');
  assert.ok(commit(['docs/b.md'], 'docs: add b').isDone);
  git('switch', '--quiet', 'main');
  const merge = git('merge', '--no-ff', '--no-edit', 'side');
  assert.equal(merge.status, 0, merge.output);
  const revert = git('revert', '--no-edit', 'side');
  assert.equal(revert.status, 0, revert.output);
  assert.match(git('log', '-1', '--format=%s').output, /^Revert "/);
});

test('checks only the files of the commit, for secrets and format, and leaves the code rules to the full check', () => {
  repository.add('server/src/helpers/ugly.ts', "export const   UGLY = 'x'\n");
  repository.add('server/src/helpers/loose.ts', 'export const isSame = (a: unknown, b: unknown) => a == b;\n');
  const loose = commit(['server/src/helpers/loose.ts']);
  assert.ok(loose.isDone, loose.output);
  const { isDone, output } = commit(['server/src/helpers/ugly.ts']);
  assert.equal(isDone, false);
  assert.match(output, /ugly\.ts/);
  assert.match(output, /npm run format/);
});

test('a file that is already gone from the folder does not stop the commit, but a secret in it does', () => {
  for (const [text, isFine] of [
    ['export const FINE = 1;\n', true],
    [`// ${SECRETS.postgresql.join('')}\n`, false],
  ]) {
    const file = 'server/src/helpers/gone.ts';
    repository.add(file, text);
    git('add', '--', file);
    repository.removeAdded();
    const { status, output } = git('commit', '--message=feat: try something');
    assert.equal(status === 0, isFine, output);
    if (!isFine) assert.match(output, /gone\.ts:1/);
  }
});

test('a cloned repository inside of the project does not stop the commit', () => {
  const folder = path.join(targetFolder, 'docs/other');
  git('clone', '--quiet', '.', folder);
  git('add', '--', 'docs/other');
  const { status, output } = git('commit', '--message=feat: try something');
  rmSync(folder, { recursive: true, force: true });
  assert.equal(status, 0, output);
});

test('finds a bad commit message and a .env file that came in without the Git checks', () => {
  git('update-ref', 'refs/remotes/origin/main', 'HEAD');
  change('kit.config.json', (text) => text.replace('"tests": true', '"tests": false'));
  git('add', '--force', '.env', 'kit.config.json');
  git('commit', '--quiet', '--no-verify', '--message=stuff');
  const { status, output } = run('check');
  git('update-ref', '-d', 'refs/remotes/origin/main');
  git('reset', '--quiet', '--soft', 'HEAD~1');
  git('rm', '--cached', '--quiet', '.env');
  assert.equal(status, 1, output);
  assert.match(output, /stuff/);
  assert.match(output, /git commit --amend/);
  assert.ok(output.includes('git rm --cached ".env"'), output);
});

test('--changes writes deleted tests first, then changed tests, then the rest, then the changes themselves', () => {
  rmSync(path.join(targetFolder, 'server/src/helpers/csv.test.ts'));
  change('client/src/helpers/api.test.ts', (text) => `${text}// more\n`);
  change('server/src/app.ts', (text) => `${text}// more\n`);
  change('package-lock.json', (text) => `${text}\n`);
  change('docs/helpers.md', (text) => `${text}\n`);
  repository.add('server/src/helpers/brand-new.ts', 'export const BRAND_NEW = 1;\n```\n');
  const index = git('ls-files', '--stage').output;
  const { status, output } = run('check', '--changes');
  assert.equal(status, 0, output);
  assert.match(output, /docs\/review-input\.md/);
  const text = read('docs/review-input.md');
  const places = [
    '# ',
    git('rev-parse', '--short', 'HEAD').output.trim(),
    'What was asked',
    'server/src/helpers/csv.test.ts',
    'client/src/helpers/api.test.ts',
    'server/src/app.ts',
    '+export const BRAND_NEW = 1;',
  ].map((part) => text.indexOf(part));
  assert.ok(!places.includes(-1), text.slice(0, 1500));
  assert.deepEqual(
    places,
    [...places].sort((one, other) => one - other),
  );
  assert.ok(!text.includes('package-lock.json') && !text.includes('docs/helpers.md'));
  assert.equal(git('ls-files', '--stage').output, index, 'What is staged stays as it is');
  rmSync(path.join(targetFolder, 'docs/review-input.md'));
});

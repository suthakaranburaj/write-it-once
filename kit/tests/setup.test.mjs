// Runs the real setup in throwaway copies of the kit, without installing packages. kit/test-setup.mjs does that.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { appendFileSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, test } from 'node:test';
import { openRepository } from '../../scripts/lib/changes.mjs';
import { listNotices } from '../../scripts/lib/check-weakened.mjs';
import { copyKit } from '../lib/copy-kit.mjs';
import { readAnswers } from '../lib/read-answers.mjs';
import { removeLeftovers } from '../lib/remove-unused.mjs';

const GOOD = {
  name: 'Mess app',
  about: 'Meals of a mess',
  due: '31 January 2027',
  database: 'sqlite',
  frontend: 'yes',
  tests: 'yes',
  ml: 'no',
  licence: 'no',
};
let root;
let project;
let gitSettings;

beforeEach(() => {
  root = mkdtempSync(path.join(tmpdir(), 'setup-'));
  project = path.join(root, 'Mess Menü app');
  gitSettings = path.join(root, 'gitconfig');
  writeFileSync(gitSettings, '[user]\nname = Test\nemail = test@example.com\n');
  copyKit(project);
});
afterEach(() => rmSync(root, { recursive: true, force: true, maxRetries: 5 }));

const inProject = (file) => path.join(project, file);
const read = (file) => readFileSync(inProject(file), 'utf8');
const has = (file) => existsSync(inProject(file));
const write = (file, text) => writeFileSync(inProject(file), text);

function run(program, options, { cwd = project, env = {} } = {}) {
  // Only the settings of this test, and not the ones of the person whose computer this is.
  const own = { ...process.env, GIT_CONFIG_GLOBAL: gitSettings, GIT_CONFIG_NOSYSTEM: '1', ...env };
  const { status, stdout, stderr } = spawnSync(program, options, { cwd, encoding: 'utf8', env: own });
  return { exitCode: status, output: `${stdout}${stderr}` };
}
const git = (...options) => run('git', options);
const toOptions = (answers) =>
  Object.entries(answers).flatMap(([name, value]) => (value === undefined ? [] : [`--${name}`, value]));

/** Runs setup. `undefined` leaves an option out. */
function setup(changes = {}, { env, hasInstall = false } = {}) {
  const options = toOptions({ ...GOOD, ...changes });
  return run(process.execPath, ['kit/setup.mjs', ...options, ...(hasInstall ? [] : ['--no-install'])], { env });
}

function startRepository() {
  git('init', '--quiet', '-b', 'main');
  git('add', '--all');
  git('commit', '--quiet', '-m', 'feat: start');
}

function commitAll() {
  git('add', '--all');
  git('commit', '--quiet', '-m', 'feat: more of mine');
}

/** Puts the kit on a made-up GitHub, and clones it from there as a student does. */
function cloneKit() {
  startRepository();
  git('commit', '--quiet', '--allow-empty', '-m', 'feat: more');
  git('tag', 'v1.0.0');
  const github = path.join(root, 'github.git');
  git('clone', '--quiet', '--bare', project, github);
  const address = 'https://github.com/suthakaranburaj/write-it-once.git';
  // Git then takes the folder for the address, and still remembers the address.
  appendFileSync(gitSettings, `[url "${github.replaceAll('\\', '/')}"]\ninsteadOf = ${address}\n`);
  project = path.join(root, 'My clone');
  const { exitCode, output } = run('git', ['clone', '--quiet', address, project], { cwd: root });
  assert.equal(exitCode, 0, output);
}
const readHistory = () => ({
  commits: git('log', '--all', '--format=%s').output.trim().split('\n'),
  branches: git('branch', '--format=%(refname:short)').output.trim().split('\n'),
  tags: git('tag', '--list').output.trim(),
  remote: git('remote').output.trim(),
});

/** Lists every file with its content, without Git's own ones. */
function readAll(folder = project) {
  const files = readdirSync(folder, { recursive: true, withFileTypes: true }).filter((entry) => entry.isFile());
  return Object.fromEntries(
    files
      .map((entry) => path.join(entry.parentPath, entry.name))
      .map((file) => [path.relative(folder, file).replaceAll(path.sep, '/'), readFileSync(file, 'latin1')])
      .filter(([name]) => !/^\.(?:git|run)\//.test(name))
      .sort(([one], [other]) => (one < other ? -1 : 1)),
  );
}

/** Lets setup fail at its last step but one, after it has written all files. */
function breakLastStep() {
  const settings = read('.claude/settings.json');
  write('.claude/settings.json', '{ broken');
  return () => write('.claude/settings.json', settings);
}

test('names all wrong options at once', () => {
  startRepository();
  const { exitCode, output } = setup({
    ...{ name: '-x-', about: '', database: 'oracle', frontend: 'maybe', licence: 'yes', tool: 'notepad' },
    colour: 'red',
  });
  assert.equal(exitCode, 2, output);
  for (const name of ['name', 'about', 'database', 'frontend', 'licence-names', 'tool', 'colour']) {
    assert.match(output, new RegExp(`--${name}\\b`), name);
  }
  assert.doesNotMatch(output, /--(?:due|tests|ml)\b/);
  assert.equal(git('status', '--porcelain').output, '');
});

test('without options it takes the name of the folder and a default for the rest', () => {
  startRepository();
  const { exitCode, output } = run(process.execPath, ['kit/setup.mjs', '--no-install']);
  assert.equal(exitCode, 0, output);
  const expected = { name: 'Mess Menü app', backend: 'express', database: 'sqlite', frontend: true, tests: false };
  assert.deepEqual(JSON.parse(read('kit.config.json')), expected);
  assert.match(
    read('README.md'),
    /^# Mess Menü app\n\nWrite here in one sentence what this project does\.\n\nDue: not set\n/,
  );
  assert.ok(!has('LICENSE') && !has('.agents/skills/ml-standards'));
});

test('a folder name that is no project name becomes "My project"', () => {
  for (const [folderName, name] of [
    ['mess-app', 'mess-app'],
    ['_test', 'My project'],
    ['a'.repeat(80), 'My project'],
  ]) {
    const { problems, answers } = readAnswers([], folderName);
    assert.deepEqual(problems, []);
    assert.equal(answers.name, name);
  }
});

test('stops on uncommitted changes and names the files', () => {
  startRepository();
  write('own notes ü.md', 'mine');
  appendFileSync(inProject('README.md'), 'mine');
  const before = readAll();
  const { exitCode, output } = setup();
  assert.equal(exitCode, 1, output);
  assert.match(output, /own notes ü\.md/);
  assert.match(output, /README\.md/);
  assert.deepEqual(readAll(), before);
});

test('goes on after its own unfinished run, and keeps an .env that the student filled in', () => {
  startRepository();
  const repair = breakLastStep();
  git('commit', '--quiet', '-am', 'feat: break it');
  const first = setup({ database: 'postgresql' });
  assert.equal(first.exitCode, 1, first.output);
  assert.match(first.output, /same command again/);
  repair();
  const own = read('.env').replace('DATABASE_URL=\n', 'DATABASE_URL=postgresql://me:secret-word@example.com/notes\n');
  write('.env', own);
  const second = setup({ database: 'postgresql' });
  assert.equal(second.exitCode, 0, second.output);
  assert.equal(read('.env'), own);
  assert.doesNotMatch(first.output + second.output, /secret-word/);
  assert.ok(!has('kit'));
});

test('keeps an .env that was there before the first run, also when that run broke off', () => {
  startRepository();
  const repair = breakLastStep();
  git('commit', '--quiet', '-am', 'feat: break it');
  const own = 'DATABASE_URL=postgresql://me:secret-word@example.com/notes\n';
  write('.env', own);
  assert.equal(setup({ database: 'postgresql' }).exitCode, 1);
  assert.equal(read('.env'), own);
  repair();
  assert.equal(setup({ database: 'postgresql' }).exitCode, 0);
  assert.equal(read('.env'), own);
});

test('an .env that only the first start of the ready project made gets the lines of the new database', () => {
  startRepository();
  write('.env', read('.env.example'));
  assert.equal(setup({ database: 'postgresql' }).exitCode, 0);
  assert.equal(read('.env'), read('.env.example'));
  assert.match(read('.env'), /^DATABASE_URL=$/m);
});

test('names the address of the old database when the .env of the student still has it', () => {
  startRepository();
  write('.env', `${read('.env.example')}MY_OWN=1\n`);
  const { exitCode, output } = setup({ database: 'postgresql' });
  assert.equal(exitCode, 0, output);
  assert.match(output, /Fill in these lines in \.env: DATABASE_URL/);
  assert.match(read('.env'), /MY_OWN=1/);
});

test('goes on when its notes were written only in part', () => {
  startRepository();
  const repair = breakLastStep();
  git('commit', '--quiet', '-am', 'feat: break it');
  assert.equal(setup().exitCode, 1);
  repair();
  // As when the computer went off while the next notes were written.
  write('kit/.setup-state.json.new', '{"answers":');
  const { exitCode, output } = setup();
  assert.equal(exitCode, 0, output);
});

test('other answers after an unfinished run leave nothing of the first ones', () => {
  startRepository();
  // Nothing answers at this address, as without the internet.
  const env = { npm_config_registry: 'http://127.0.0.1:9', npm_config_fetch_retries: '0', npm_config_cache: root };
  const first = setup({ database: 'postgresql', licence: 'yes', 'licence-names': 'Asha' }, { env, hasInstall: true });
  assert.equal(first.exitCode, 1, first.output);
  assert.ok(has('kit/setup.mjs') && has('.agents/skills/database/mongodb.md'));
  assert.equal(setup({ database: 'mongodb', frontend: 'no' }).exitCode, 0);
  const second = readAll();

  rmSync(project, { recursive: true });
  copyKit(project);
  startRepository();
  assert.equal(setup({ database: 'mongodb', frontend: 'no' }).exitCode, 0);
  assert.deepEqual(Object.keys(second), Object.keys(readAll()));
  assert.deepEqual(second, readAll());
});

test('stops when another file was changed between the two runs', () => {
  startRepository();
  const repair = breakLastStep();
  git('commit', '--quiet', '-am', 'feat: break it');
  assert.equal(setup().exitCode, 1);
  repair();
  appendFileSync(inProject('scripts/start.mjs'), '// mine\n');
  appendFileSync(inProject('AGENTS.md'), 'My own rule\n');
  const { exitCode, output } = setup();
  assert.equal(exitCode, 1, output);
  assert.match(output, /scripts\/start\.mjs/);
  assert.match(output, /AGENTS\.md/);
  assert.doesNotMatch(output, /server\/|settings\.json/);
  assert.match(read('AGENTS.md'), /My own rule/);
});

test('without Git, a file that was changed between the two runs is not lost either', () => {
  const repair = breakLastStep();
  assert.equal(setup({ git: 'none' }).exitCode, 1);
  repair();
  appendFileSync(inProject('AGENTS.md'), 'My own rule\n');
  const { exitCode, output } = setup({ git: 'none' });
  assert.equal(exitCode, 1, output);
  assert.match(output, /AGENTS\.md/);
  assert.match(read('AGENTS.md'), /My own rule/);
});

test('a ZIP without Git asks for --git start or none', () => {
  const before = readAll();
  const { exitCode, output } = setup();
  assert.equal(exitCode, 2, output);
  assert.match(output, /--git start/);
  assert.match(output, /--git none/);
  assert.deepEqual(readAll(), before);
});

test('--git start saves the untouched kit as the first commit', () => {
  const { exitCode, output } = setup({ git: 'start' });
  assert.equal(exitCode, 0, output);
  assert.match(output, /git add --all/);
  assert.equal(git('rev-list', '--count', 'main').output.trim(), '1');
  assert.match(git('show', 'HEAD:README.md').output, /kit/);
  assert.equal(git('show', 'HEAD:.env').exitCode, 128);
  assert.notEqual(git('status', '--porcelain').output, '');
});

test('--git start also works when the Git checks are on already', () => {
  // As after git init and npm ci. The kit has made-up passwords in its tests, and the checks would find them.
  git('init', '--quiet', '-b', 'main');
  git('config', 'core.hooksPath', '.githooks');
  const { exitCode, output } = setup({ git: 'start' });
  assert.equal(exitCode, 0, output);
  assert.equal(git('rev-list', '--count', 'main').output.trim(), '1');
});

test('--git start without a Git name and email stops before any change and shows the two commands', () => {
  writeFileSync(gitSettings, '');
  const before = readAll();
  const { exitCode, output } = setup({ git: 'start' });
  assert.equal(exitCode, 1, output);
  assert.match(output, /git config --global user\.name/);
  assert.match(output, /git config --global user\.email/);
  assert.deepEqual(readAll(), before);
  assert.ok(!has('.git'));
});

test('works on a computer without Git', () => {
  const env = { PATH: root, Path: root };
  assert.match(setup({ git: 'start' }, { env }).output, /Git is not installed/);
  const { exitCode, output } = setup({ git: 'none' }, { env });
  assert.equal(exitCode, 0, output);
  assert.equal(output.match(/Git checks are off/g)?.length, 1);
  // In a folder inside another repository, these commands would save the files of that one.
  assert.doesNotMatch(output, /git (?:add|commit)/);
  assert.ok(has('server/src/main.ts') && !has('kit'));
});

test('a ZIP inside another Git repository counts as without Git', () => {
  writeFileSync(path.join(root, '.gitignore'), '');
  run('git', ['init', '--quiet', '-b', 'main'], { cwd: root });
  run('git', ['add', '.gitignore'], { cwd: root });
  run('git', ['commit', '--quiet', '-m', 'feat: outer'], { cwd: root });
  const readOuter = () => run('git', ['log', '--all', '--format=%H %s'], { cwd: root }).output;
  const listStaged = () => run('git', ['diff', '--cached', '--name-only'], { cwd: root }).output;
  const before = readOuter();
  assert.equal(setup().exitCode, 2);
  assert.equal(setup({ git: 'start' }).exitCode, 0);
  assert.equal(readOuter(), before);
  assert.equal(listStaged(), '');
  assert.ok(has('.git'));
});

test('an untouched clone gets a history of its own', () => {
  cloneKit();
  // As npm leaves it, which the student or the AI tool has run before.
  git('config', 'core.hooksPath', '.githooks');
  const { exitCode, output } = setup();
  assert.equal(exitCode, 0, output);
  assert.deepEqual(readHistory(), {
    ...{ commits: ['chore: start with the untouched kit'], branches: ['main'], tags: '', remote: '' },
  });
  assert.match(git('show', 'HEAD:README.md').output, /kit/);
  assert.match(output, /history of its own[^]*git remote add origin/);
  assert.match(git('status', '--porcelain').output, /^ D kit\/setup\.mjs$/m);
});

test('a clone with work of the student keeps its history and its address', () => {
  cloneKit();
  const start = readHistory();
  const works = {
    'a commit': () => git('commit', '--quiet', '--allow-empty', '-m', 'feat: mine'),
    'a second branch': () => git('branch', 'idea'),
    'a stash': () => {
      appendFileSync(inProject('README.md'), 'mine');
      git('stash', 'push', '--quiet');
    },
    'another address': () => git('remote', 'set-url', 'origin', 'https://github.com/asha/mess-app.git'),
    'the address of a fork': () => git('remote', 'set-url', 'origin', 'https://github.com/asha/write-it-once.git'),
  };
  for (const [name, work] of Object.entries(works)) {
    const own = path.join(root, name);
    run('git', ['clone', '--quiet', 'https://github.com/suthakaranburaj/write-it-once.git', own], { cwd: root });
    project = own;
    work();
    const before = readHistory();
    assert.equal(before.commits.length >= start.commits.length, true, name);
    const { exitCode, output } = setup();
    assert.equal(exitCode, 0, `${name}: ${output}`);
    assert.deepEqual(readHistory(), before, name);
    assert.doesNotMatch(output, /history of its own/, name);
    // Otherwise the first push would go to the kit.
    assert.equal(/git remote set-url origin/.test(output), !name.includes('address'), name);
  }
});

test('an untouched clone without a Git name and email stops before any change', () => {
  cloneKit();
  const before = { ...readHistory(), files: readAll() };
  writeFileSync(gitSettings, '');
  const { exitCode, output } = setup();
  assert.equal(exitCode, 1, output);
  assert.match(output, /git config --global user\.name/);
  assert.deepEqual({ ...readHistory(), files: readAll() }, before);
});

test('keeps odd text as text', () => {
  startRepository();
  const odd = 'He said "hi" & $HOME `dir` %PATH% {{name}} 😀';
  const about = `${odd}\n[mongodb] # not a title ${'ü'.repeat(500)}`;
  const { exitCode, output } = setup({ about, due: 'soon & "late"', name: 'Asha & Co' });
  assert.equal(exitCode, 0, output);
  const expected = [...about.replace('\n', ' ')].slice(0, 300).join('');
  for (const file of ['README.md', 'AGENTS.md']) {
    assert.ok(read(file).split('\n').includes(expected), file);
  }
  assert.match(read('README.md'), /soon & "late"/);
  assert.equal(JSON.parse(read('kit.config.json')).name, 'Asha & Co');
});

test('writes a LICENSE only with yes, and with the given names', () => {
  startRepository();
  const kitLicence = read('LICENSE');
  assert.equal(setup().exitCode, 0);
  assert.ok(!has('LICENSE'));

  git('reset', '--quiet', '--hard');
  git('clean', '--quiet', '-fd');
  const { exitCode, output } = setup({ licence: 'yes', 'licence-names': 'Asha Rao,  Ben Müller ' });
  assert.equal(exitCode, 0, output);
  assert.match(read('LICENSE'), /^MIT License\n\nCopyright \(c\) 20\d\d Asha Rao, Ben Müller\n/);
  assert.notEqual(read('LICENSE'), kitLicence);
});

test('removes what does not belong to the project', () => {
  startRepository();
  const { exitCode, output } = setup({ database: 'mongodb', frontend: 'no' });
  assert.equal(exitCode, 0, output);
  for (const file of [
    ...['kit', '.agents/skills/setup', '.claude/skills/setup', '.github/workflows/kit.yml', 'LICENSE'],
    ...['.agents/skills/ml-standards', '.claude/skills/ml-standards', '.agents/skills/database/sql.md'],
    ...['.agents/skills/frontend-standards', '.claude/skills/frontend-standards', 'e2e', 'client'],
  ]) {
    assert.ok(!has(file), file);
  }
  assert.ok(has('.claude/skills/database/mongodb.md'));

  git('reset', '--quiet', '--hard');
  git('clean', '--quiet', '-fd');
  assert.equal(setup({ ml: 'yes' }).exitCode, 0);
  for (const file of ['.claude/skills/ml-standards/SKILL.md', '.claude/skills/frontend-standards/SKILL.md', 'e2e']) {
    assert.ok(has(file), file);
  }
  assert.ok(!has('.claude/skills/database/mongodb.md'));
});

test('keeps the work of a student who has built before setup, and stops where it would have to write over it', () => {
  const service = 'server/src/modules/notes/notes.service.ts';
  const page = 'client/src/app/page.tsx';
  const name = 'client/src/messages/common.messages.ts';
  // Once in a ZIP without Git, and once with everything committed.
  for (const git of ['none', undefined]) {
    if (!git) startRepository();
    for (const file of [service, page]) appendFileSync(inProject(file), '// mine\n');
    if (!git) commitAll();
    const before = readAll();
    for (const changes of [{ database: 'mongodb' }, { frontend: 'no' }]) {
      const { exitCode, output } = setup({ git, ...changes });
      assert.equal(exitCode, 1, output);
      assert.match(output, changes.database ? /notes\.service\.ts/ : /page\.tsx/);
      assert.deepEqual(readAll(), before);
    }
    const repair = breakLastStep();
    if (!git) commitAll();
    assert.equal(setup({ git }).exitCode, 1);
    repair();
    // The second run after a break keeps it too.
    const { exitCode, output } = setup({ git });
    assert.equal(exitCode, 0, output);
    for (const file of [service, page]) assert.match(read(file), /\/\/ mine\n$/);
    assert.match(read(name), /Mess app/);
    rmSync(project, { recursive: true });
    copyKit(project);
  }
  appendFileSync(inProject(name), '// mine\n');
  const { exitCode, output } = setup({ git: 'none' });
  assert.equal(exitCode, 1, output);
  assert.match(output, /common\.messages\.ts/);
});

test('what the tools made in client/ goes too when there is no website', () => {
  startRepository();
  for (const file of ['client/.next/types/a.ts', 'client/next-env.d.ts', 'server/src/database/generated/client.ts']) {
    mkdirSync(path.dirname(inProject(file)), { recursive: true });
    write(file, 'export const made = 1;\n');
  }
  const { exitCode, output } = setup({ database: 'mongodb', frontend: 'no' });
  assert.equal(exitCode, 0, output);
  assert.ok(!has('client') && !has('server/src/database/generated'));
});

test('MongoDB without a website leaves nothing of the ready project behind', () => {
  startRepository();
  const readyFiles = JSON.parse(read('kit/ready-files.json'));
  assert.equal(setup({ database: 'mongodb', frontend: 'no' }).exitCode, 0);
  const files = Object.keys(readAll());
  for (const place of ['client', 'e2e', 'playwright.config.ts', 'server/prisma']) assert.ok(!has(place), place);
  assert.equal(
    openRepository(project)
      .readChanges()
      .files.some(({ file }) => file === 'package.json'),
    true,
  );
  assert.deepEqual(listNotices(openRepository(project).readChanges()), []);

  // The same as from a kit that never had a ready project.
  rmSync(project, { recursive: true });
  copyKit(project);
  for (const file of readyFiles) rmSync(inProject(file), { force: true });
  startRepository();
  assert.equal(setup({ database: 'mongodb', frontend: 'no' }).exitCode, 0);
  const isWrittenByTools = (file) => ['docs/helpers.md', 'package-lock.json'].includes(file);
  assert.deepEqual(
    files.filter((file) => !isWrittenByTools(file)),
    Object.keys(readAll()).filter((file) => !isWrittenByTools(file)),
  );
});

test('with the rules for machine learning, Git ignores data sets and models', () => {
  const listIgnored = () => {
    const files = ['data/train.csv', 'models/best.pkl', 'server/src/models/user.ts', '.env', '.DS_Store'];
    return git('check-ignore', ...files)
      .output.trim()
      .split('\n');
  };
  startRepository();
  assert.deepEqual(listIgnored(), ['.env', '.DS_Store']);
  assert.equal(setup().exitCode, 0);
  assert.deepEqual(listIgnored(), ['.env', '.DS_Store']);
  git('reset', '--quiet', '--hard');
  git('clean', '--quiet', '-fd');
  assert.equal(setup({ ml: 'yes' }).exitCode, 0);
  assert.deepEqual(listIgnored(), ['data/train.csv', 'models/best.pkl', '.env', '.DS_Store']);
});

test('kit/ goes last, and stays when an earlier step failed', () => {
  startRepository();
  breakLastStep();
  git('commit', '--quiet', '-am', 'feat: break it');
  const { exitCode, output } = setup();
  assert.equal(exitCode, 1, output);
  assert.match(output, /settings\.json/);
  assert.ok(has('kit/setup.mjs') && has('kit/base'));
});

test('the same answers give the same files, byte by byte', () => {
  startRepository();
  assert.equal(setup().exitCode, 0);
  const first = readAll();
  rmSync(project, { recursive: true });
  copyKit(project);
  startRepository();
  assert.equal(setup().exitCode, 0);
  assert.deepEqual(readAll(), first);
});

test('the first check after setup does not list the deleted files of the kit', () => {
  startRepository();
  assert.equal(setup().exitCode, 0);
  const changes = openRepository(project).readChanges();
  assert.deepEqual(
    changes.files.filter(({ file, oldFile }) => /^kit\/|kit\.yml$/.test(`${file}\n${oldFile}`)),
    [],
  );
  assert.ok(changes.files.some(({ file, status }) => file === 'README.md' && status === 'changed'));
  assert.deepEqual(listNotices(changes), []);
  // A folder of the student with the same name counts as every other one.
  mkdirSync(inProject('kit'));
  write('kit/own.ts', 'export const own = 1;\n');
  assert.ok(
    openRepository(project)
      .readChanges()
      .files.some(({ file }) => file === 'kit/own.ts'),
  );
});

test('warns about a folder name that breaks npm', () => {
  const odd = path.join(root, 'Work & 100%');
  copyKit(odd);
  project = odd;
  const before = readAll();
  const { exitCode, output } = setup({ git: 'none' });
  assert.equal(exitCode, 1, output);
  assert.match(output, /& or %/);
  assert.deepEqual(readAll(), before);
});

test('without a website the folder client/ goes too, but never with a file of the student in it', async () => {
  const client = path.join(root, 'client');
  const makeLeftover = () => {
    mkdirSync(path.join(client, '.next/dev'), { recursive: true });
    writeFileSync(path.join(client, '.next/dev/trace'), '');
    // On Linux, next dev makes this one too, and it stays empty.
    mkdirSync(path.join(client, 'cache'));
  };
  makeLeftover();
  await removeLeftovers(root, { database: 'sqlite', hasFrontend: false });
  assert.ok(!existsSync(client));
  makeLeftover();
  writeFileSync(path.join(client, 'own.txt'), 'mine');
  await removeLeftovers(root, { database: 'sqlite', hasFrontend: false });
  assert.deepEqual(
    readdirSync(client).filter((name) => name !== 'cache'),
    ['own.txt'],
  );
});

// Runs all checks in a Git repository whose path has a space, a non-English letter and brackets.
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { after, afterEach, before, test } from 'node:test';
import { pathToFileURL } from 'node:url';
import { buildTryProject, REPOSITORY } from '../lib/try-project.mjs';
import { createRepository } from './support/git-project.mjs';
import { createScriptRunner } from './support/try-scripts.mjs';

const targetFolder = path.join(REPOSITORY, '.try', 'Mess Menü app (1)');
const { run, change, undoChanges } = createScriptRunner(targetFolder);
const repository = createRepository(targetFolder);
const load = (name) => import(pathToFileURL(path.join(targetFolder, `scripts/lib/${name}.mjs`)));

/** Without tests, the helper list leaves out test helpers, so it has to be regenerated. */
function turnTestsOff() {
  change('kit.config.json', (text) => text.replace('"tests": true', '"tests": false'));
  change('docs/helpers.md', (text) => text);
  assert.equal(run('helper-list').status, 0);
}

before(async () => {
  const choices = { database: 'sqlite', hasFrontend: true, hasTests: true, name: 'Mess Menü app' };
  assert.equal(await buildTryProject({ targetFolder, ...choices }), 0);
  repository.start();
});
afterEach(() => {
  undoChanges();
  repository.removeAdded();
});
after(() => repository.remove());

test('a fresh project passes, including Next.js route folders and a skill pack', () => {
  const page = `export default function NotePage() {\n  return null;\n}\n`;
  repository.add('client/src/app/notes/[noteId]/page.tsx', page);
  repository.add('client/src/app/(shop)/@side/page.tsx', page.replace('NotePage', 'SidePage'));
  repository.add('.agents/skills/pack/SKILL.md', '#   Pack\n* a\n\n\n\n- b');
  repository.add('.agents/skills/pack/Run It.js', 'var a = eval("1")');
  repository.add('.agents/skills/pack/Types.ts', 'export default (a: any) => a');
  const { status, output } = run('check');
  assert.equal(status, 0, output);
  assert.match(output, /All \d+ checks passed\.\nLast step before you call a feature done.*ponytail-review/);
  assert.ok(output.split('\n').length < 5, output);
});

test('finds a planted problem for each check, names the file and the fix, and runs no tests with tests off', () => {
  const copied = Array.from({ length: 12 }, (_, index) => `  list.push(value * ${index} + list.length);`).join('\n');
  const makeCopy = (name) =>
    `/**\n * Adds.\n * @words add, sum\n */\nexport function ${name}(list: number[], value: number): void {\n${copied}\n}\n`;
  turnTestsOff();
  repository.add('server/src/helpers/first-copy.ts', makeCopy('addFirst'));
  // A feature may be called "tests", and duplicates in it count too.
  repository.add('server/src/modules/tests/tests.second-copy.ts', makeCopy('addSecond'));
  repository.add('server/src/helpers/ugly.ts', "export const   UGLY = 'x'\n");
  repository.add('server/src/helpers/wrong-type.ts', 'export const WRONG: number = `x`;\n');
  repository.add('server/src/helpers/loose.ts', 'export const isSame = (a: unknown, b: unknown) => a == b;\n');
  repository.add('server/src/modules/notes/tools.ts', 'export const TOOL = 1;\n');
  repository.add(
    'docs/notes.txt',
    `address: ${['postgres', 'ql://asha:kX9vQ2mB7tR4@db.example.com/notes'].join('')}\n`,
  );
  repository.add('client/src/helpers/map.ts', 'export const KEY = process.env.NEXT_PUBLIC_MAP_SECRET;\n');
  change('.env.example', (text) => `${text}\n# Only for this test.\nNEXT_PUBLIC_MAP_SECRET=\n`);
  change('server/src/helpers/case-names.test.ts', (text) => text.replace(/\bit\(/, 'it.skip('));
  const { status, output } = run('check');
  assert.equal(status, 1, output);
  for (const expected of [
    /ugly\.ts[^]*npm run format|npm run format[^]*ugly\.ts/,
    /server\/src\/helpers\/wrong-type\.ts.*TS2322/,
    /server\/src\/helpers\/loose\.ts:1:\d+ .*eqeqeq/,
    /first-copy\.ts.*second-copy\.ts|second-copy\.ts.*first-copy\.ts/,
    /docs\/notes\.txt:1.*PostgreSQL/,
    /modules\/notes\/tools\.ts.*notes\./,
    /NEXT_PUBLIC_MAP_SECRET/,
    /description.*isSame in server\/src\/helpers\/loose\.ts/,
    /case-names\.test\.ts.*\.skip/,
  ]) {
    assert.match(output, expected);
  }
  assert.doesNotMatch(output, /Last step/);
  assert.ok(!output.includes('kX9vQ2mB7tR4'));
  assert.ok(!/tests? passed|Test Files/.test(output), output);
  assert.ok(output.split('\n').length < 80, `${output.split('\n').length} lines`);
});

test('shows a failed test, and explains how to turn on the database tests', () => {
  change('.env', (text) => text.replace(/^TEST_DATABASE_URL=.*$/m, 'TEST_DATABASE_URL='));
  const broken = "import { expect, it } from 'vitest';\n\nit('planted to fail', () => {\n  expect(1).toBe(2);\n});\n";
  repository.add('client/src/helpers/planted.test.ts', broken);
  const { status, output } = run('check');
  assert.equal(status, 1, output);
  assert.match(output, /planted\.test\.ts.*planted to fail/);
  assert.match(output, /node scripts\/start\.mjs --test-db/);
  assert.ok(!output.includes('DATABASE_URL="'), output);
});

test('without Git, skips what needs Git and says so', () => {
  renameSync(path.join(targetFolder, '.git'), path.join(targetFolder, '.git-away'));
  try {
    turnTestsOff();
    const { status, output } = run('check');
    assert.equal(status, 0, output);
    // The folder is inside the kit's repository, where "git init" would be the wrong advice.
    for (const text of [output, run('check', '--staged').output]) {
      assert.match(text, /not the root of a Git repository/);
      assert.match(text, /has no repository yet.*git init/);
    }
  } finally {
    renameSync(path.join(targetFolder, '.git-away'), path.join(targetFolder, '.git'));
  }
});

test('--unused reports nothing in a fresh project, and ignores the helpers', () => {
  const fresh = run('check', '--unused');
  assert.equal(fresh.status, 0, fresh.output);
  repository.add('server/src/forgotten.ts', 'export const FORGOTTEN = 1;\n');
  const { status, output } = run('check', '--unused');
  assert.equal(status, 1);
  assert.match(output, /forgotten\.ts/);
});

test('before setup, the full check only asks to run setup first', () => {
  repository.add('kit/setup.mjs', '');
  for (const options of [[], ['--unused']]) {
    const { status, output } = run('check', ...options);
    assert.equal(status, 2, output);
    assert.match(output, /node kit\/setup\.mjs/);
  }
});

test('reports an unknown option', () => {
  const { status, output } = run('check', '--stagd');
  assert.equal(status, 2);
  assert.match(output, /--staged/);
});

test('shows at most 40 lines, then "and 12 more"', async () => {
  const { shorten } = await load('program-output');
  const lines = Array.from({ length: 52 }, (_, index) => `line ${index + 1}`);
  const shown = shorten(lines).split('\n');
  assert.equal(shown.length, 41);
  assert.match(shown.at(-1), /and 12 more/);
  assert.equal(shorten(lines.slice(0, 40)).split('\n').length, 40);
});

test('reports files with a wrong name', async () => {
  const { findWrongNames } = await load('check-names');
  for (const [file, expected] of [
    ['server/src/modules/notes/Helper.ts', /kebab-case/],
    ['server/src/modules/notes/tools.ts', /notes\./],
    ['client/src/hooks/useNotes.ts', /kebab-case.*use-notes\.ts/],
    ['client/src/Components/note-card.tsx', /kebab-case/],
    ['client/src/hooks/index.ts', /index/],
    ['scripts/my_script.mjs', /kebab-case.*my-script\.mjs/],
    ['e2e/blankPage.spec.ts', /kebab-case/],
    ['server/src/helpers/Übung.ts', /kebab-case.* ubung\.ts/],
  ]) {
    const [problem, ...others] = findWrongNames([file]);
    assert.match(problem ?? `nothing for ${file}`, expected);
    assert.ok(problem.startsWith(file));
    assert.equal(others.length, 0);
  }
  const fine = [
    'server/src/modules/notes/index.ts',
    'server/src/modules/notes/notes.service.test.ts',
    'server/src/modules/study-notes/study-notes.types.ts',
    'client/src/app/notes/[noteId]/page.tsx',
    'client/src/app/(shop)/[...slug]/not-found.tsx',
    'client/src/app/_parts/@modal/(.)photo/page.tsx',
    'server/src/helpers/README.md',
    'docs/My Notes.ts',
    '.agents/skills/pack/Run It.js',
    'server/vitest.config.ts',
  ];
  assert.deepEqual(findWrongNames(fine), []);
});

test('reports a setting missing from .env.example, and one that nothing uses', async () => {
  const { findWrongSettings } = await load('check-settings');
  const sources = [
    { file: 'server/src/settings.ts', text: 'const settingsSchema = z.object({\n  MAIL_SENDER: z.string(),\n});' },
    { file: 'client/src/settings.ts', text: "process.env.NEXT_PUBLIC_TITLE; process.env['MAP_STYLE'] === 'x';" },
    { file: 'server/prisma.config.ts', text: "process.env.HIDE_NEWS = '1'; // such as process.env.NEXT_PUBLIC_..." },
    { file: 'client/src/a.test.ts', text: 'process.env.ONLY_IN_A_TEST' },
    { file: 'e2e/a.ts', text: 'process.env.CI; process.env.NODE_ENV' },
  ];
  const complete = '# Sender.\nMAIL_SENDER=\n# Title.\nNEXT_PUBLIC_TITLE=x\n# Style.\nMAP_STYLE=\n';
  assert.deepEqual(findWrongSettings({ sources, example: complete }), []);
  const problems = findWrongSettings({
    sources,
    example: '# Title.\nNEXT_PUBLIC_TITLE=x\nOLD_ONE=1\n# A.\nMAP_STYLE=\n',
  });
  assert.equal(problems.length, 3, problems.join('\n'));
  assert.match(problems.join('\n'), /MAIL_SENDER.*server\/src\/settings\.ts.*\.env\.example/);
  assert.match(problems.join('\n'), /OLD_ONE.*nothing uses/i);
  assert.match(problems.join('\n'), /OLD_ONE.*comment/);
});

test('rejects NEXT_PUBLIC_MAP_KEY, but accepts it with a public note', async () => {
  const { findPublicSecrets } = await load('check-settings');
  const [problem] = findPublicSecrets('# The key for the map.\nNEXT_PUBLIC_MAP_KEY=\n');
  assert.match(problem, /NEXT_PUBLIC_MAP_KEY[^]*# public: /);
  assert.deepEqual(findPublicSecrets('# public: limited to our website\nNEXT_PUBLIC_MAP_KEY=\n'), []);
  assert.equal(findPublicSecrets('# public:\nNEXT_PUBLIC_MAP_TOKEN=\n').length, 1);
  assert.deepEqual(findPublicSecrets('# Only for the server.\nMAP_KEY=\n# Title.\nNEXT_PUBLIC_TITLE=\n'), []);
});

test('never accepts NEXT_PUBLIC_DATABASE_URL', async () => {
  const { findPublicSecrets } = await load('check-settings');
  for (const name of ['NEXT_PUBLIC_DATABASE_URL', 'NEXT_PUBLIC_API_SECRET', 'NEXT_PUBLIC_PASSWORD']) {
    const [problem] = findPublicSecrets(`# public: it is fine\n${name}=\n`);
    assert.match(problem, new RegExp(`${name}: anyone can read this in the browser`));
  }
});

test('fails when a test gains .skip, and lists a deleted test file without failing', async () => {
  const { openRepository } = await load('changes');
  const { findWeakenedTests, listNotices } = await load('check-weakened');
  const look = () => {
    const changes = openRepository(targetFolder).readChanges();
    return { weakened: findWeakenedTests(changes), notices: listNotices(changes) };
  };
  assert.deepEqual(look(), { weakened: [], notices: [] });

  rmSync(path.join(targetFolder, 'server/src/helpers/csv.test.ts'));
  rmSync(path.join(targetFolder, 'server/src/helpers/csv.ts'));
  change('client/src/helpers/api.test.ts', (text) => `${text}\nit.skipIf(false)('x', () => undefined);\n`);
  change('eslint.config.mjs', (text) => `${text}\n// changed\n`);
  // Without this file, commits are no longer checked.
  change('.githooks/pre-commit', (text) => text);
  rmSync(path.join(targetFolder, '.githooks/pre-commit'));
  const { weakened, notices } = look();
  assert.deepEqual(weakened, []);
  assert.equal(notices.length, 5, notices.join('\n'));
  assert.match(notices.join('\n'), /deleted check settings.*pre-commit/i);
  assert.match(notices[0], /deleted test.*csv\.test\.ts/i);
  assert.match(notices.join('\n'), /changed test.*api\.test\.ts/i);
  assert.match(notices.join('\n'), /deleted.*csv\.ts/i);
  assert.match(notices.join('\n'), /eslint\.config\.mjs/);
  repository.git('checkout', '--', 'server');

  for (const weak of [
    "it.skip('x', f)",
    "describe.only('x', f)",
    "it('x', { skip: true }, f)",
    "it.skip.each([])('x', f)",
  ]) {
    repository.add('server/src/helpers/new.test.ts', `${weak};\n`);
    assert.match(look().weakened.join('\n'), /new\.test\.ts.*\.skip or \.only/, weak);
  }
});

/** Creates fake tools in an empty folder that only exit with a code, and stubs what `code` prints. */
function createFakeTools(code) {
  const root = mkdtempSync(path.join(tmpdir(), 'fake-tools-'));
  const write = (file, text) => {
    mkdirSync(path.dirname(path.join(root, file)), { recursive: true });
    writeFileSync(path.join(root, file), text);
  };
  for (const folder of ['', 'server/', 'client/']) {
    for (const tool of [
      'eslint',
      'prettier',
      'typescript',
      'jscpd',
      'secretlint',
      'knip',
      'prisma',
      'next',
      'vitest',
    ]) {
      write(`${folder}node_modules/${tool}/package.json`, '{ "bin": "tool.js" }');
      write(`${folder}node_modules/${tool}/tool.js`, code);
    }
  }
  write('scripts/helper-list.mjs', code);
  return root;
}

test('a tool that crashes never counts as "no problems"', async () => {
  const checks = await load('tool-checks');
  const { checkTests } = await load('test-checks');
  const root = createFakeTools('process.exitCode = 3;');
  const project = { root, database: 'sqlite', hasFrontend: true };
  const results = await Promise.all([
    checks.checkLint(root),
    checks.checkFormat(root),
    checks.checkTypes(root, 'server'),
    checks.checkCopies(root, 'server/src'),
    checks.checkSecrets(root, ['a.txt']),
    checks.checkUnused(root),
    checks.checkUpToDate(root, 'helper-list'),
    checks.prepareTools(project),
    checkTests(project, 'server', { getValue: () => 'x' }).then(({ problems }) => problems),
  ]);
  rmSync(root, { recursive: true });
  for (const [index, problems] of results.entries()) {
    assert.match(problems.join('\n'), /crashed.*exit code 3.*npm install/, `check ${index}`);
  }
});

test('says why a tool crashed, even if only part of it did, and never shows its raw output', async () => {
  const { checkLint, checkSecrets } = await load('tool-checks');
  const root = createFakeTools(`
    const isFirstPart = process.argv.some((file) => file === '.' || file.endsWith('file-0.ts'));
    console.log(JSON.stringify([{ filePath: 'raw', messages: [] }]));
    if (isFirstPart) console.error('out of memory');
    process.exitCode = isFirstPart ? 2 : 0;
  `);
  const files = Array.from({ length: 201 }, (_, index) => `file-${index}.ts`);
  for (const problems of [await checkLint(root), await checkSecrets(root, files)]) {
    assert.match(problems.join('\n'), /crashed[^]*out of memory/);
    assert.ok(!problems.join('\n').includes('raw'), problems.join('\n'));
  }
  rmSync(root, { recursive: true });
});

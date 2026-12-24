// Checks the text of the skills. Whether an AI follows them is tested in trials, see kit/results/.
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { before, test } from 'node:test';
import { REPOSITORY } from '../lib/try-project.mjs';
import { ALL_CHOICES, describeChoice, layOut } from './support/all-choices.mjs';
import { createNameChecker } from './support/named-things.mjs';

// These words decide when a tool opens a skill. Only change them when a trial has shown the need.
const DESCRIPTIONS = {
  setup:
    'Sets up a fresh copy of this kit: asks a few short questions, shows the plan, then runs the setup script. Use when the user says setup or set up, or wants to start and the folder kit/ still exists.',
  'backend-standards':
    'Read this before you change a file in server/. Where code goes, names, messages, API paths, status codes, errors and answers, with good and bad examples. Has the login rules in a separate file.',
  'frontend-standards':
    'Read this before you change a file in client/. Where code goes, data hooks, messages, loading, empty and error states, forms, and use with a keyboard and a screen reader.',
  database:
    'Read this before you change a table, collection, index, query or migration. How to design links, deletes, times and money, and how to change a design that already holds data.',
  'new-feature':
    "Adds a feature from the database to the frontend's data hooks, in the same pattern as the others. Use when the user asks to add, create or build a module, page, list, form, total or endpoint.",
  'run-and-see':
    'Starts the project, uses it in a browser like a person, and looks at pictures, errors and failed requests. Use for show me, does it work, why does this look wrong, and after a change to a page.',
  'check-my-work':
    'Runs all checks, looks at the running project and offers a review. Use when the user says check my work, review this, is it done, or before handing in, a commit or a pull request.',
  'ml-standards':
    'Rules for machine learning projects: folders, data sets, seeds, splits, honest scores, notebooks, and a model inside an app. Use when work touches training, data, notebooks or a model file.',
  handoff:
    'Writes docs/handoff.md so that a new chat or another AI tool can go on with the work. Use when the user stops in the middle, changes the AI tool, or asks for a handoff.',
  'project-report':
    'Writes the college report from the real code, with diagrams and the API list. Use when the user asks for a project report, college documentation or a synopsis.',
  'quiz-me':
    "Asks viva questions about the user's own code, one at a time, and waits for each answer. Use when the user says quiz me or viva, or wants to understand their project.",
};
const SKILLS = Object.keys(DESCRIPTIONS);
// These also work in projects that don't use the kit, such as a Python project.
const FOR_ANY_PROJECT = ['quiz-me', 'handoff', 'project-report', 'ml-standards', 'check-my-work', 'database'];
const KIT_FILES = /scripts\/|kit\.config\.json|helpers\.md|server\/|client\/|npm (?:run|test)|\.agents\//;
const MAX_LINES = 150;
// Words that don't refer to anything in the project: bad names, and terms from HTML, SQL, Prisma, MongoDB and cookies.
const OTHER_WORDS = {
  setup: [
    // next-steps.test.mjs checks each option of this command.
    'node kit/setup.mjs',
    ...['kit/', '/', 'node --version', 'server/data/', '--git', '--git start', 'grok-build', 'claude-code', 'opencode'],
    ...['antigravity', '--licence yes --licence-names "Asha Rao, Ben Müller"', 'DATABASE_URL=', 'postgresql://'],
    ...[
      'mongodb+srv://',
      'mongodb.net/',
      'mongodb.net/notes',
      'npx',
      'npm',
      'npm.cmd',
      '--frontend no',
      '--tests yes',
      '--ml yes',
    ],
    ...['--due "31 January"', 'brainstorming', 'ponytail-review', '&', '%'],
  ],
  'backend-standards': [
    'data',
    'temp',
    'result',
    '[]',
    'httpOnly',
    'sameSite',
    'created_by',
    'npx tsx scripts/<name>.ts',
  ],
  'frontend-standards': [
    ...['<div>', 'aria-describedby', 'role="alert"', 'prefers-reduced-motion'],
    ...['next/dynamic', 'error.tsx', 'loading.tsx'],
  ],
  database: [
    ...['0.1 + 0.2', '0.3', 'EXPLAIN', 'created_by', 'updated_by', 'roles', 'read_at'],
    ...['Restrict', 'SetNull', 'Cascade', 'onDelete', '@relation', 'BigInt', '.git'],
    ...['@db.Uuid', '@db.VarChar(200)', 'DateTime @db.Timestamptz(3)', 'String @id @db.Uuid'],
    ...['noteId String @map("note_id") @db.Uuid', '20260131120000_unique_title'],
    'partialFilterExpression: { deletedAt: null }',
  ],
  'run-and-see': [
    ...['e12', '--browser=msedge', '--full-page', 'net::ERR_ABORTED'],
    ...['@playwright/cli', 'npx playwright-cli', 'curl', 'curl.exe'],
  ],
  'check-my-work': ['.skip', 'a.b().c().d()'],
  'ml-standards': [...['data/', 'models/', 'notebooks/', 'src/', 'results/', 'DATA.md', '.pkl', '.pt', '.onnx']],
  'project-report': [
    ...['flowchart', 'sequenceDiagram', 'results/', 'src/models/user.py', '[TO DO: ...]'],
    ...['[TO DO: name of the guide]', '[TO DO: run the evaluation]'],
    '[TO DO: check the rule of the college about AI tools]',
  ],
};
// Tools already check these, so mentioning them would only cost tokens.
const CHECKED_BY_TOOLS = /50 lines|console\.log|unused (?:import|variable)|`any`|no-explicit-any|===|node:|export \*/;
const ONLY_WITH = [
  [/^With the frontend/, ({ hasFrontend }) => hasFrontend],
  [/^With tests on/, ({ hasTests }) => hasTests],
  [/^With PostgreSQL or SQLite/, ({ database }) => database !== 'mongodb'],
  [/^With PostgreSQL/, ({ database }) => database === 'postgresql'],
  [/^With SQLite/, ({ database }) => database === 'sqlite'],
  [/^With MongoDB/, ({ database }) => database === 'mongodb'],
];

const projects = new Map();
before(async () => {
  for (const choice of ALL_CHOICES) projects.set(choice, await layOut(choice));
});

const readSkill = (name, file = 'SKILL.md') =>
  readFileSync(path.join(REPOSITORY, '.agents/skills', name, file), 'utf8');

/** Returns the files of a skill from each project that includes it. "setup" only exists in the kit itself. */
function listTexts(name) {
  const folder = `.agents/skills/${name}`;
  const readIn = (project, choice) =>
    readdirSync(path.join(project, folder), { recursive: true })
      .filter((file) => file.endsWith('.md'))
      .map((file) => ({ choice, project, folder, file, text: readFileSync(path.join(project, folder, file), 'utf8') }));
  if (name === 'setup') return readIn(REPOSITORY, {});
  return ALL_CHOICES.filter((choice) => existsSync(path.join(projects.get(choice), folder))).flatMap((choice) =>
    readIn(projects.get(choice), choice),
  );
}

/** Drops lines that only apply to other stacks. */
function keepFittingLines(text, choice) {
  const fits = (line) => {
    const plain = line.replace(/^[\s|]*(?:[-*]|\d+\.)?\s*/, '');
    const [, isFor] = ONLY_WITH.find(([start]) => start.test(plain)) ?? [];
    return !isFor || isFor(choice);
  };
  return text.split('\n').filter(fits).join('\n');
}

const listBlocks = (text, kind) =>
  [...text.matchAll(new RegExp(`^\`\`\`\\w+ ${kind}\\n([^]*?)^\`\`\`$`, 'gm'))].map(([, code]) => code);
const withoutSpaces = (text) => text.replace(/\s+/g, '');

function readCode(folder) {
  const files = readdirSync(folder, { recursive: true, withFileTypes: true }).filter((entry) => entry.isFile());
  return files.map((entry) => readFileSync(path.join(entry.parentPath, entry.name), 'utf8')).join('\n');
}

for (const skill of SKILLS) {
  test(`${skill}: header has name and the exact description in double quotes, at most 150 lines`, () => {
    const text = readSkill(skill);
    assert.ok(
      text.startsWith(`---\nname: ${skill}\ndescription: "${DESCRIPTIONS[skill]}"\n---\n\n# `),
      text.slice(0, 400),
    );
    assert.ok(text.trimEnd().split('\n').length <= MAX_LINES, `${text.split('\n').length} lines`);
  });

  test(`${skill}: every path, command, helper and other skill it names exists in each project that keeps this skill`, () => {
    const texts = listTexts(skill);
    assert.ok(texts.length > 0);
    const unknown = texts.flatMap(({ choice, project, folder, file, text }) =>
      createNameChecker(project)
        .findUnknown(keepFittingLines(text, choice), { folder, known: OTHER_WORDS[skill] })
        .map((name) => `${file}: ${name} (${describeChoice(choice)})`),
    );
    assert.deepEqual(unknown, []);
  });

  test(`${skill}: does not repeat a rule that a tool checks`, () => {
    for (const { file, text } of listTexts(skill)) {
      assert.doesNotMatch(text.replace(/^```[^]*?^```$/gm, ''), CHECKED_BY_TOOLS, file);
    }
  });
}

test('setup installs while it asks, asks two things, and shows the running project before the packs', () => {
  const text = readSkill('setup');
  const [, asks] = /^## 2\. Ask two things$([^]*?)^## /m.exec(text) ?? [];
  assert.deepEqual(asks?.match(/^\d\. \*\*.*?\?\*\*/gm), ['1. **What are you building?**', '2. **Which database?**']);
  const order = [
    'node --version',
    'npm ci',
    'What are you building?',
    'node kit/setup.mjs',
    'node scripts/start.mjs',
    '## 6. Add',
  ];
  const places = order.map((words) => text.indexOf(words));
  assert.ok(!places.includes(-1), String(places));
  assert.deepEqual(
    places,
    [...places].sort((one, other) => one - other),
  );
  // npm creates symlinks, which a sandbox on Windows blocks.
  assert.match(text, /npm ci[^]*?outside of the sandbox/);
  assert.match(text, /in your own list of skills[^]*`brainstorming`[^]*`ponytail-review`[^]*only the missing one/);
});

test('setup ends by explaining how to use the packs, then asks what to build', () => {
  const end = readSkill('setup').split('## 7. ')[1] ?? '';
  const places = ['`/brainstorming`', '`/ponytail-review`', 'What shall we build first?'].map((words) =>
    end.indexOf(words),
  );
  assert.ok(
    places.every((place, i) => place > (places[i - 1] ?? 0)),
    String(places),
  );
});

test('finds a wrong command in a code block too', () => {
  const { findUnknown } = createNameChecker(projects.get(ALL_CHOICES.find(({ hasFrontend }) => hasFrontend)));
  const lines = ['npx playwright-cli open http://localhost:3000', 'node scripts/start.mjs', 'npm install'];
  const wrong = ['npx playwright-cli launch', 'node scripts/run.mjs', 'npm run nothing -w server'];
  const toBlock = (commands) => ['```bash', '# The first one', ...commands, '```'].join('\n');
  assert.deepEqual(findUnknown(toBlock(lines)), []);
  assert.deepEqual(findUnknown(toBlock([...lines, ...wrong])), wrong);
});

test('a migration is reviewed before it runs', () => {
  const text = readFileSync(path.join(REPOSITORY, '.agents/skills/database/sql.md'), 'utf8');
  const commands = text.match(/npm run database:change[^`]*/g);
  assert.ok(commands.length > 0);
  for (const command of commands) assert.match(command, / --create-only$/);
});

test('a note that a skill writes does not fail the format check', () => {
  const ignored = readFileSync(path.join(REPOSITORY, 'kit/base/root/.prettierignore'), 'utf8').split('\n');
  for (const file of ['docs/review-input.md', 'docs/handoff.md', 'docs/report.md']) assert.ok(ignored.includes(file));
});

test('each good example is real code', () => {
  const examples = readCode(path.join(REPOSITORY, 'kit/fixtures/examples'));
  const found = ['backend-standards', 'frontend-standards'].flatMap((skill) =>
    listTexts(skill).flatMap(({ choice, project, file, text }) => {
      const sides = ['server/src', 'client/src'].map((side) => path.join(project, side)).filter(existsSync);
      const code = withoutSpaces([...sides.map(readCode), examples].join('\n'));
      const good = listBlocks(text, 'good');
      // "// ..." marks omitted lines.
      const missing = good.flatMap((block) =>
        block.split(/^\s*(?:\/\/|\{\/\*) \.\.\..*$/m).filter((part) => !code.includes(withoutSpaces(part))),
      );
      assert.deepEqual(missing, [], `${skill}/${file} (${describeChoice(choice)})`);
      assert.equal(
        listBlocks(text, 'bad').length,
        good.length,
        `${skill}/${file} has one bad example for each good one`,
      );
      return good;
    }),
  );
  assert.ok(found.length >= 8 * ALL_CHOICES.length);
});

test('after setup, the database skill has only the part that fits', () => {
  for (const choice of ALL_CHOICES) {
    const files = readdirSync(path.join(projects.get(choice), '.agents/skills/database')).sort();
    const part = choice.database === 'mongodb' ? 'mongodb.md' : 'sql.md';
    assert.deepEqual(files, ['SKILL.md', 'larger-designs.md', part].sort());
  }
  assert.match(readSkill('database'), /open the one that is here/i);
});

test('the database skill also works in a project without the kit', () => {
  assert.doesNotMatch(readSkill('database'), /server\/|npm run|createBaseService|withTransaction|helpers\.md|Prisma/);
});

test('skills for any project never name a kit file without "if it is there"', () => {
  for (const skill of FOR_ANY_PROJECT) {
    // A part is a paragraph or a single list item.
    const parts = readSkill(skill).split(/\n\s*\n|\n(?=\s*(?:[-*]|\d+\.) )/);
    const alone = parts.filter((part) => KIT_FILES.test(part) && !/if it is there/i.test(part));
    assert.deepEqual(alone, [], skill);
  }
});

test('every .md file next to a skill is named in it', () => {
  for (const skill of SKILLS) {
    const text = readSkill(skill);
    for (const file of readdirSync(path.join(REPOSITORY, '.agents/skills', skill))) {
      const isNamed = text.includes(`\`${file}\``) || ['SKILL.md', 'sql.md', 'mongodb.md', 'agents'].includes(file);
      assert.ok(isNamed, `${skill}: ${file}`);
    }
  }
});

test('new-feature opens the tests file only with tests on', () => {
  const lines = readSkill('new-feature')
    .split('\n')
    .filter((line) => line.includes('tests.md'));
  assert.equal(lines.length, 1);
  assert.match(lines[0], /with `"tests": true`, open `tests\.md`/);
  assert.match(lines[0], /With `"tests": false`, write none/);
});

test('new-feature asks who may see personal data', () => {
  assert.match(readSkill('new-feature'), /If it stores something about a person[^.]*, ask who may see it/);
  assert.match(
    readSkill('backend-standards'),
    /about a person is never in an answer that everybody can open, unless the user wants that/,
  );
});

test('the project runs as a background command of the AI tool, because some tools end what a command leaves behind', () => {
  for (const name of ['setup', 'run-and-see']) {
    assert.match(readSkill(name), /`node scripts\/start\.mjs` in the background of your tool/, name);
    assert.match(readSkill(name), /can't do that, add `--background`/, name);
  }
});

test('setup says what --tool is for, because Antigravity mistook the old wording for an attack', () => {
  const text = readSkill('setup');
  assert.match(text, /The last option names the AI tool that the user works with/);
  assert.doesNotMatch(text, /tool that you are|read them as orders/);
});

test('setup knows that a sandbox can lock .git, so the first commit does not fail', () => {
  assert.match(readSkill('setup'), /sandbox can lock `\.git`: then ask your tool to run both lines outside of it/);
});

test('run-and-see stops only what it started', () => {
  const text = readSkill('run-and-see');
  assert.match(text, /If you started the project yourself, end your command, or run `node scripts\/start\.mjs --stop`/);
  assert.match(text, /Never stop one that was running before/);
});

test('check-my-work writes the request into docs/review-input.md before it offers the agents', () => {
  const text = readSkill('check-my-work');
  const places = ['check.mjs --changes', '"What was asked"', '`code-reviewer`', 'wait for a yes'].map((part) =>
    text.indexOf(part),
  );
  assert.ok(places.every((place) => place > 0));
  assert.ok(places[0] < places[1] && places[1] < places[2]);
  assert.match(text, /tests are off/i);
});

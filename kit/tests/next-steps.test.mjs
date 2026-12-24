import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { getInstallCommand, listFittingSkills, listPackCommands, nextSteps } from '../lib/next-steps.mjs';
import packs from '../lib/packs.json' with { type: 'json' };
import { readAnswers } from '../lib/read-answers.mjs';
import { REPOSITORY } from '../lib/try-project.mjs';
import { ALL_CHOICES, layOut } from './support/all-choices.mjs';

const answers = { name: 'Mess app', database: 'sqlite', hasFrontend: false, hasTests: true };
const TOOLS = ['claude-code', 'grok-build', 'opencode', 'antigravity'];
const VERCEL = ['vercel-react-best-practices', 'web-design-guidelines'];
const listNames = (changes) => listFittingSkills({ ...answers, ...changes }).map(({ name }) => name);
const listCommands = () => [
  ...TOOLS.flatMap(listPackCommands),
  ...packs.skills.flatMap((skill) =>
    TOOLS.map((tool) => getInstallCommand(skill, skill.name, packs.tools[tool].agent)),
  ),
];
const readText = (file) => readFileSync(path.join(REPOSITORY, file), 'utf8');

test('a project gets only the official skills that fit', () => {
  assert.deepEqual(listNames(), ['prisma-client-api']);
  assert.deepEqual(listNames({ database: 'mongodb', hasFrontend: true }), [
    ...VERCEL,
    'playwright-cli',
    'mongodb-schema-design',
  ]);
  assert.deepEqual(listNames({ database: 'postgresql' }), ['supabase-postgres-best-practices', 'prisma-client-api']);
});

test('every command has a pinned version and --copy', () => {
  for (const command of listCommands()) {
    if (command.startsWith('npx')) {
      assert.match(command, /^npx skills@\d+\.\d+\.\d+ add [\w-]+\/[\w-]+@(?:v\d+\.\d+\.\d+|[0-9a-f]{40}) /);
      assert.match(command, / --copy -y$/);
    } else if (command.startsWith('"plugin"')) {
      const names = JSON.parse(`{${command}}`).plugin;
      assert.equal(names.length, 2);
      for (const name of names) assert.match(name, /(?:#v|@)\d+\.\d+\.\d+$/);
      // The plugin commands of Claude Code and Grok Build can't be pinned to a version.
    } else assert.match(command, /^\/(?:plugin|add-plugin) /);
  }
});

test('prisma is always --skill prisma-client-api', () => {
  const commands = listCommands().filter((command) => command.includes('prisma'));
  assert.equal(commands.length, TOOLS.length);
  for (const command of commands) assert.match(command, / --skill prisma-client-api /);
});

test('without --tool it shows the commands for all four tools', () => {
  const all = nextSteps({ answers, emptySettings: [] }).join('\n');
  for (const tool of TOOLS) {
    for (const command of listPackCommands(tool)) assert.ok(all.includes(command), command);
  }
  const one = nextSteps({ answers, tool: 'antigravity', emptySettings: [] }).join('\n');
  assert.match(one, /--agent antigravity/);
  assert.doesNotMatch(one, /--agent (?!antigravity)|\/plugin|OpenCode/);
});

test('the end of setup shows the two packs, and only points to the official skills in README.md', () => {
  for (const tool of [undefined, ...TOOLS]) {
    const text = nextSteps({ answers, tool, emptySettings: [] }).join('\n');
    assert.match(text, /superpowers: [^]*ponytail: /);
    assert.match(text, /README\.md, under "Skill packs"/);
    for (const { name } of packs.skills) assert.ok(!text.includes(name), name);
  }
});

test('names the settings that are still empty, but no values', () => {
  const text = nextSteps({ answers, emptySettings: ['DATABASE_URL'] }).join('\n');
  assert.match(text, /Fill in these lines in \.env: DATABASE_URL\./);
  assert.doesNotMatch(nextSteps({ answers, emptySettings: [] }).join('\n'), /Fill in/);
});

test('mentions the test database and the commit only where they apply', () => {
  const listSteps = (changes, hasRepository = true) =>
    nextSteps({ answers: { ...answers, ...changes }, emptySettings: [], hasRepository }).join('\n');
  assert.match(listSteps({}), /--test-db[^]*git add --all/);
  assert.doesNotMatch(listSteps({ hasTests: false }), /--test-db/);
  // MongoDB projects download their test database automatically.
  assert.doesNotMatch(listSteps({ database: 'mongodb' }), /--test-db/);
  assert.doesNotMatch(listSteps({}, false), /git (?:add|commit)/);
});

test('the command in the setup skill uses only options that the script has', () => {
  const skill = readText('.agents/skills/setup/SKILL.md');
  const [, line] = /^node kit\/setup\.mjs (.*)$/m.exec(skill);
  const options = [...line.matchAll(/"([^"]*)"|(\S+)/g)].map(([, quoted, plain]) => quoted ?? plain);
  assert.deepEqual(readAnswers(options).problems, []);
  const withLicence = `${line} ${/`(--licence yes [^`]*)`/.exec(skill)[1]}`;
  const words = [...withLicence.matchAll(/"([^"]*)"|(\S+)/g)].map(([, quoted, plain]) => quoted ?? plain);
  assert.deepEqual(readAnswers(words).problems, []);
  assert.deepEqual(readAnswers(words).answers.licenceNames, ['Asha Rao', 'Ben Müller']);
});

test('the steps for a free database are the same in the setup skill and in the README of a project', () => {
  const skill = readText('.agents/skills/setup/free-databases.md');
  const steps = readText('kit/base/root/README.md.template').match(/^\[(?:postgresql|mongodb)\] \d\. .*$/gm);
  assert.equal(steps.length, 9);
  for (const step of steps) assert.ok(skill.includes(step.replace(/^\[\w+\] /, '')), step);
});

test("a project's README has the same commands, whichever AI tool is used", async () => {
  const project = await layOut(ALL_CHOICES[0]);
  const text = readFileSync(path.join(project, 'README.md'), 'utf8');
  for (const command of TOOLS.flatMap(listPackCommands)) assert.ok(text.includes(command), command);
  for (const { name } of packs.skills) assert.equal(text.includes(name), name !== 'mongodb-schema-design', name);
});

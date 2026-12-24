// Runs sync-ai-files.mjs in a small folder with made-up skills, independent of the texts of the real ones.
import assert from 'node:assert/strict';
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { beforeEach, test } from 'node:test';
import { REPOSITORY } from '../lib/try-project.mjs';
import { createScriptRunner } from './support/try-scripts.mjs';

const folder = path.join(REPOSITORY, '.try', 'ai files ü');
const { read, run } = createScriptRunner(folder);
const sync = (...options) => run('sync-ai-files', ...options);
const has = (file) => existsSync(path.join(folder, file));
const PASSED = { status: 0, output: '' };
const COMMAND =
  'If you edited one of them, make that change in .agents/ first, where the originals are, or it will be lost. Then run: node scripts/sync-ai-files.mjs';

function write(file, text) {
  mkdirSync(path.dirname(path.join(folder, file)), { recursive: true });
  writeFileSync(path.join(folder, file), text);
}
const makeSkill = (name, text = 'Text.') => `---\nname: ${name}\ndescription: "What ${name} does."\n---\n\n${text}\n`;

beforeEach(() => {
  rmSync(folder, { recursive: true, force: true });
  cpSync(path.join(REPOSITORY, 'scripts'), path.join(folder, 'scripts'), { recursive: true });
  cpSync(path.join(REPOSITORY, '.agents/agents'), path.join(folder, '.agents/agents'), { recursive: true });
  write('AGENTS.md', '# Rules\n');
  write('.agents/skills/database/SKILL.md', makeSkill('database'));
  write('.agents/skills/database/sql.md', 'More.\n');
  write('.agents/skills/check-my-work/SKILL.md', makeSkill('check-my-work'));
});

test('writes every copy, and a second run changes nothing', () => {
  assert.deepEqual(sync(), PASSED);
  for (const file of ['SKILL.md', 'sql.md']) {
    assert.equal(read(`.claude/skills/database/${file}`), read(`.agents/skills/database/${file}`));
  }
  const [, body] = read('.agents/agents/code-reviewer.md').split('\n---\n');
  for (const place of ['.agents', '.claude']) {
    assert.equal(read(`${place}/skills/check-my-work/agents/code-reviewer.md`), body.trimStart());
  }
  assert.equal(has('.cursor/skills'), false);
  assert.equal(has('.opencode/skills'), false);
  const copies = ['.claude/settings.json', 'opencode.jsonc', '.claude/agents/security-checker.md'].map(read);
  assert.deepEqual(sync('--check'), PASSED);
  assert.deepEqual(sync(), PASSED);
  assert.deepEqual(['.claude/settings.json', 'opencode.jsonc', '.claude/agents/security-checker.md'].map(read), copies);
});

test('each tool gets the front matter that makes the agents read-only', () => {
  sync();
  const description =
    'description: "Looks for security problems in a change and reports them. Changes nothing. Use only when the user asks for it or says yes to it."';
  const headers = {
    '.claude': ['name: security-checker', description, 'tools: Read, Grep, Glob'],
    '.cursor': ['name: security-checker', description, 'readonly: true'],
    '.opencode': [description, 'mode: subagent', 'permission:', '  edit: deny', '  bash: deny'],
    '.agents': [
      'name: security-checker',
      description,
      'tools:',
      '  - read_file',
      '  - send_message',
      'subagent: true',
      'mainAgent: false',
    ],
  };
  const bodies = Object.entries(headers).map(([tool, expected]) => {
    const [header, ...rest] = read(`${tool}/agents/security-checker.md`).split('\n---\n');
    assert.deepEqual(header.split('\n'), ['---', ...expected]);
    return rest.join('\n---\n');
  });
  assert.equal(new Set(bodies).size, 1);
});

test('keeps the AI tools away from .env, but not from .env.example', () => {
  sync();
  const { permissions, env } = JSON.parse(read('.claude/settings.json'));
  const expected = ['./', './server/', './client/'].flatMap((place) =>
    ['.env', '.env.local', '.env.*.local'].map((name) => `Read(${place}${name})`),
  );
  assert.deepEqual(permissions, { deny: expected });
  const matcher = new RegExp(env.PONYTAIL_SUBAGENT_MATCHER);
  assert.deepEqual(
    ['code-reviewer', 'security-checker', 'Explore', 'code-reviewer-2'].map((name) => matcher.test(name)),
    [false, false, true, true],
  );
  const opencode = read('opencode.jsonc').replace(/^\s*\/\/.*$/gm, '');
  // The order matters: in OpenCode the last matching rule wins.
  assert.deepEqual(Object.entries(JSON.parse(opencode).permission.read), [
    ['*.env', 'deny'],
    ['*.env.*', 'deny'],
    ['*.env.example', 'allow'],
  ]);
});

test('--check exits with 1 and names the outdated copy', () => {
  sync();
  write('.agents/skills/database/sql.md', 'Other.\n');
  assert.deepEqual(sync('--check'), {
    status: 1,
    output: `These generated copies are out of date: .claude/skills/database. ${COMMAND}`,
  });
  assert.equal(read('.claude/skills/database/sql.md'), 'More.\n');
  sync();
  write('.claude/skills/database/old.md', 'Left over.\n');
  write('.claude/agents/code-reviewer.md', read('.claude/agents/code-reviewer.md').replace('Glob', 'Glob, Bash'));
  write('.agents/agents/code-reviewer.md', read('.agents/agents/code-reviewer.md').replace('  - read_file\n', ''));
  const { status, output } = sync('--check');
  assert.equal(status, 1);
  assert.equal(
    output,
    `These generated copies are out of date: .agents/agents/code-reviewer.md, .claude/agents/code-reviewer.md, .claude/skills/database. ${COMMAND}`,
  );
  assert.deepEqual(sync(), PASSED);
  assert.equal(has('.claude/skills/database/old.md'), false);
  assert.deepEqual(sync('--check'), PASSED);
});

test('a copy with different line endings is not outdated', () => {
  sync();
  write('.claude/skills/database/sql.md', 'More.\r\n');
  write('.agents/agents/code-reviewer.md', read('.agents/agents/code-reviewer.md').replaceAll('\n', '\r\n'));
  assert.deepEqual(sync('--check'), PASSED);
});

test('keeps the other entries in .claude/settings.json', () => {
  const own = {
    enabledPlugins: { 'superpowers@claude-plugins-official': true },
    permissions: { allow: ['Bash(npm test)'], deny: ['Read(./private/**)', 'Read(./.env)'] },
    env: { MY_SETTING: '1' },
    hooks: { Stop: [{ hooks: [{ type: 'command', command: 'echo done' }] }] },
  };
  sync();
  write('.claude/settings.json', JSON.stringify(own, null, 4));
  assert.equal(sync('--check').output, `These generated copies are out of date: .claude/settings.json. ${COMMAND}`);
  assert.deepEqual(sync(), PASSED);
  const text = read('.claude/settings.json');
  assert.match(text, /^ {4}"permissions"/m);
  const { env, permissions, ...others } = JSON.parse(text);
  assert.deepEqual(others, { enabledPlugins: own.enabledPlugins, hooks: own.hooks });
  assert.equal(env.MY_SETTING, '1');
  assert.deepEqual(permissions.allow, own.permissions.allow);
  assert.deepEqual(permissions.deny.slice(0, 2), own.permissions.deny);
  assert.equal(permissions.deny.length, 10);
  assert.deepEqual(sync(), PASSED);
  assert.equal(read('.claude/settings.json'), text);
});

test("never overwrites a .claude/settings.json that it can't read", () => {
  const broken = '{\n  // my note\n  "env": {}\n}\n';
  write('.claude/settings.json', broken);
  const { status, output } = sync();
  assert.equal(status, 1);
  assert.match(output, /\.claude\/settings\.json is not valid JSON/);
  assert.equal(read('.claude/settings.json'), broken);
});

test('never rewrites an opencode.jsonc that someone changed', () => {
  sync();
  const changed = read('opencode.jsonc').replace(
    '{\n',
    '{\n  /* my packs, */\n  "plugin": ["superpowers@git+https://example.com/pack.git#v1"], // "read": {}\n',
  );
  write('opencode.jsonc', changed);
  assert.deepEqual(sync(), PASSED);
  assert.equal(read('opencode.jsonc'), changed);
  const without = '{\n  // my own file\n  "plugin": ["one",],\n}\n';
  write('opencode.jsonc', without);
  for (const options of [[], ['--check']]) {
    const { status, output } = sync(...options);
    assert.equal(status, 1);
    assert.match(output, /opencode\.jsonc/);
    assert.match(output, /"permission": \{[^]*"\*\.env": "deny"[^]*"\*\.env\.example": "allow"/);
  }
  assert.equal(read('opencode.jsonc'), without);
});

test('finds a later rule in opencode.jsonc that allows .env again', () => {
  sync();
  const good = read('opencode.jsonc');
  const addRule = (rule) => write('opencode.jsonc', good.replace('"*.env.example": "allow"', `$&,\n      ${rule}`));
  addRule('"notes/*": "deny"');
  assert.deepEqual(sync('--check'), PASSED);
  addRule('"*": "allow"');
  const { status, output } = sync('--check');
  assert.equal(status, 1);
  assert.match(output, /No later rule may allow more/);
});

test("leaves skills and agents alone that are not the kit's", () => {
  const long = makeSkill('brainstorming', 'x\n'.repeat(400)).replace('What', 'Very long. '.repeat(900));
  write('.claude/skills/brainstorming/SKILL.md', long);
  write('.agents/skills/my-own/SKILL.md', long);
  write('.claude/agents/my-agent.md', 'Mine.\n');
  assert.deepEqual(sync(), PASSED);
  assert.equal(read('.claude/skills/brainstorming/SKILL.md'), long);
  assert.equal(read('.claude/agents/my-agent.md'), 'Mine.\n');
  assert.equal(has('.claude/skills/my-own'), false);
  assert.deepEqual(sync('--check'), PASSED);
});

test('skips a kit skill that setup removed, and removes its old copies', () => {
  sync();
  rmSync(path.join(folder, '.agents/skills/database'), { recursive: true });
  rmSync(path.join(folder, '.agents/skills/check-my-work'), { recursive: true });
  rmSync(path.join(folder, '.agents/agents/security-checker.md'));
  assert.match(sync('--check').output, /\.claude\/agents\/security-checker\.md.*\.claude\/skills\/database/);
  assert.deepEqual(sync(), PASSED);
  for (const file of [
    '.claude/skills/database',
    '.claude/skills/check-my-work',
    '.agents/skills/check-my-work',
    '.claude/agents/security-checker.md',
    '.cursor/agents/security-checker.md',
    '.opencode/agents/security-checker.md',
  ]) {
    assert.equal(has(file), false, file);
  }
});

test('fails above 60 lines, 150 lines and 2,000 tokens, and shows the numbers', () => {
  write('AGENTS.md', 'a\n'.repeat(61));
  write('.agents/skills/database/SKILL.md', makeSkill('database', 'b\n'.repeat(147)));
  const { status, output } = sync();
  assert.equal(status, 1);
  assert.match(output, /AGENTS\.md has 61 lines, but the limit is 60/);
  assert.match(output, /\.agents\/skills\/database\/SKILL\.md has 15\d lines, but the limit is 150/);
  write('AGENTS.md', `${'a'.repeat(8000)}\n`);
  write('.agents/skills/database/SKILL.md', makeSkill('database'));
  assert.match(sync('--check').output, /2,\d{3} tokens[^]*the limit is 2,000/);
  write('AGENTS.md', 'a\n'.repeat(60));
  assert.deepEqual(sync(), PASSED);
});

test("names a skill whose front matter can't be read", () => {
  write('.agents/skills/database/SKILL.md', '---\nname: database\ndescription: Tables: how to\n---\n');
  const { status, output } = sync();
  assert.equal(status, 1);
  assert.match(output, /\.agents\/skills\/database\/SKILL\.md[^]*double quotes/);
});

test('accepts client/AGENTS.md only when it contains nothing but the Next.js block', () => {
  const block = readFileSync(path.join(REPOSITORY, 'kit/base/frontend/AGENTS.md'), 'utf8');
  write('client/AGENTS.md', block);
  assert.deepEqual(sync(), PASSED);
  write('client/AGENTS.md', `${block}\n- Always use blue buttons.\n`);
  const { status, output } = sync('--check');
  assert.equal(status, 1);
  assert.match(output, /client\/AGENTS\.md[^]*Next\.js/);
});

test('the copies in the kit itself are up to date', () => {
  const { run: runInKit } = createScriptRunner(REPOSITORY);
  assert.deepEqual(runInKit('sync-ai-files', '--check'), PASSED);
});

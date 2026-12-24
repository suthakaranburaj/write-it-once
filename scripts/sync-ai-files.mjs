// Copies the skills and agents from .agents/ to where each AI tool expects them: node scripts/sync-ai-files.mjs
// [--check]
// With --check it only reports outdated copies.
import { existsSync, mkdirSync, readdirSync, readFileSync, rmdirSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  AGENT_HEADERS,
  CLAUDE_SETTINGS,
  KIT_AGENTS,
  KIT_SKILLS,
  OPENCODE_FILE,
  OPENCODE_LINES,
  OPENCODE_RULES,
} from './lib/kit-ai-files.mjs';
import { messages } from './lib/messages.mjs';
import { runScript } from './lib/written-file.mjs';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const COMMAND = 'node scripts/sync-ai-files.mjs';
const SKILLS = '.agents/skills';
const SKILL_COPIES = '.claude/skills';
const AGENTS = '.agents/agents';
const AGENT_TEXTS = `${SKILLS}/check-my-work/agents`;
const CLAUDE_FILE = '.claude/settings.json';
const NEXT_BLOCK = /^<!-- BEGIN:nextjs-agent-rules -->(?:(?!<!-- )[^])*<!-- END:nextjs-agent-rules -->$/;

const LIMITS = { agentsFile: 60, skill: 150, tokens: 2000 };
const LETTERS_PER_TOKEN = 4;

await runScript(() => {
  const skills = KIT_SKILLS.filter((name) => exists(`${SKILLS}/${name}/SKILL.md`));
  const headers = [
    ...skills.map((name) => readHeader(`${SKILLS}/${name}/SKILL.md`)),
    ...listAgents().map((name) => readHeader(`${AGENTS}/${name}.md`)),
  ];
  const problems = [...findTooLong(skills, headers), ...findOwnRulesInClient(), ...findMissingInOpencode()];
  const old = listOldFiles(listWantedFiles(skills));
  if (process.argv.includes('--check')) {
    const places = [...new Set(old.map(({ file }) => toPlace(file)))].sort();
    if (places.length > 0) problems.push(messages.aiFiles.old(places, COMMAND));
  } else for (const { file, content } of old) writeFile(file, content);
  if (problems.length > 0) throw new Error(problems.join('\n'));
});

function exists(file) {
  return existsSync(path.join(ROOT, file));
}

function readText(file) {
  return readFileSync(path.join(ROOT, file), 'utf8').replaceAll('\r\n', '\n');
}

/** Writes a file. If the content is null, deletes it along with any folders that become empty. */
function writeFile(file, content) {
  const target = path.join(ROOT, file);
  if (content !== null) {
    mkdirSync(path.dirname(target), { recursive: true });
    writeFileSync(target, content);
    return;
  }
  rmSync(target);
  for (let folder = path.dirname(target); readdirSync(folder).length === 0; folder = path.dirname(folder)) {
    rmdirSync(folder);
  }
}

function listFiles(folder) {
  if (!exists(folder)) return [];
  return readdirSync(path.join(ROOT, folder), { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => path.relative(ROOT, path.join(entry.parentPath, entry.name)).replaceAll(path.sep, '/'));
}

function listAgents() {
  return KIT_AGENTS.filter((name) => exists(`${AGENTS}/${name}.md`));
}

/** Splits a file into its front matter (name and description) and the body. */
function readHeader(file) {
  const [, header, body] = /^---\n([^]*?)\n---\n+([^]*)$/.exec(readText(file)) ?? [];
  const [, name] = /^name: (\S+)$/m.exec(header) ?? [];
  // An unquoted ": " breaks the front matter, and the tool then doesn't find the skill at all.
  const [, description] = /^description: (".+")$/m.exec(header) ?? [];
  if (!name || !description) throw new Error(messages.aiFiles.noHeader(file));
  return { name, description, body };
}

/** Returns every file this script writes, with its content. */
function listWantedFiles(skills) {
  const agents = listAgents().map((name) => readHeader(`${AGENTS}/${name}.md`));
  const files = new Map();
  for (const agent of agents) {
    for (const [folder, makeHeader] of Object.entries(AGENT_HEADERS)) {
      files.set(`${folder}/${agent.name}.md`, `---\n${makeHeader(agent).join('\n')}\n---\n\n${agent.body}`);
    }
    // Without front matter, for people who only install this skill.
    if (skills.includes('check-my-work')) files.set(`${AGENT_TEXTS}/${agent.name}.md`, agent.body);
  }
  for (const name of skills) {
    for (const file of listFiles(`${SKILLS}/${name}`)) if (!files.has(file)) files.set(file, readText(file));
  }
  for (const [file, content] of [...files]) {
    if (file.startsWith(`${SKILLS}/`)) files.set(file.replace(SKILLS, SKILL_COPIES), content);
  }
  files.set(CLAUDE_FILE, addClaudeSettings());
  if (!exists('opencode.jsonc')) files.set('opencode.jsonc', OPENCODE_FILE);
  return files;
}

/** Returns the files that differ from the wanted state. Content is null for files that should be deleted. */
function listOldFiles(wanted) {
  const changed = [...wanted].filter(([file, content]) => !exists(file) || readText(file) !== content);
  const own = [
    ...KIT_SKILLS.flatMap((name) => listFiles(`${SKILL_COPIES}/${name}`)),
    ...listFiles(AGENT_TEXTS),
    ...Object.keys(AGENT_HEADERS).flatMap((folder) => KIT_AGENTS.map((name) => `${folder}/${name}.md`)),
  ];
  const leftOver = own.filter((file) => !wanted.has(file) && exists(file));
  return [
    ...changed.map(([file, content]) => ({ file, content })),
    ...leftOver.map((file) => ({ file, content: null })),
  ];
}

/** Skills are named by folder, agents by file. */
function toPlace(file) {
  return file.startsWith(`${SKILL_COPIES}/`) ? file.split('/').slice(0, 3).join('/') : file;
}

/** Adds missing entries and keeps everything a user or a skill pack added. */
function addClaudeSettings() {
  const text = exists(CLAUDE_FILE) ? readText(CLAUDE_FILE) : '{}\n';
  const settings = parseClaudeSettings(text);
  const deny = settings.permissions?.deny ?? [];
  const missing = CLAUDE_SETTINGS.deny.filter((rule) => !deny.includes(rule));
  const env = { ...CLAUDE_SETTINGS.env, ...settings.env };
  if (missing.length === 0 && Object.keys(CLAUDE_SETTINGS.env).every((name) => settings.env?.[name])) return text;
  const permissions = { ...settings.permissions, deny: [...deny, ...missing] };
  const [indent] = /^[ \t]+(?=")/m.exec(text) ?? ['  '];
  return `${JSON.stringify({ ...settings, permissions, env }, null, indent)}\n`;
}

function parseClaudeSettings(text) {
  try {
    return JSON.parse(text);
  } catch (error) {
    throw new Error(messages.aiFiles.notJson(CLAUDE_FILE, error.message));
  }
}

/** Reports what is missing in OpenCode's config. It may contain the user's comments, so it is never rewritten. */
function findMissingInOpencode() {
  if (!exists('opencode.jsonc')) return [];
  const read = parseWithComments(readText('opencode.jsonc'))?.permission?.read;
  const rules = Object.entries(read ?? {});
  // The last matching rule wins, so a later one could allow the files again.
  const later = rules.slice(rules.findIndex(([pattern]) => pattern in OPENCODE_RULES));
  const isComplete =
    Object.entries(OPENCODE_RULES).every(([pattern, rule]) => read?.[pattern] === rule) &&
    later.every(([pattern, rule]) => pattern in OPENCODE_RULES || rule === 'deny');
  return isComplete ? [] : [messages.aiFiles.opencode(OPENCODE_LINES)];
}

/** Parses JSON with comments and trailing commas. Quoted strings are left alone. */
function parseWithComments(text) {
  const keepTexts = (pattern) => (line) => line.replace(pattern, (_, quoted) => quoted ?? '');
  const withoutComments = keepTexts(/("(?:\\.|[^"\\])*")|\/\/[^\n]*|\/\*[^]*?\*\//g)(text);
  try {
    return JSON.parse(keepTexts(/("(?:\\.|[^"\\])*")|,(?=\s*[}\]])/g)(withoutComments));
  } catch {
    return null;
  }
}

/** Finds instructions that are too long, since tools load them in every session. */
function findTooLong(skills, headers) {
  const rules = exists('AGENTS.md') ? readText('AGENTS.md') : '';
  const files = [
    ['AGENTS.md', rules, LIMITS.agentsFile],
    ...skills.map((name) => [`${SKILLS}/${name}/SKILL.md`, readText(`${SKILLS}/${name}/SKILL.md`), LIMITS.skill]),
  ];
  const tooLong = files
    .map(([file, text, most]) => ({ file, most, count: countLines(text) }))
    .filter(({ count, most }) => count > most)
    .map(({ file, count, most }) => messages.aiFiles.tooManyLines(file, count, most));
  const start = [rules, ...headers.flatMap(({ name, description }) => [name, description])].join('');
  const tokens = Math.ceil(start.length / LETTERS_PER_TOKEN);
  return tokens > LIMITS.tokens ? [...tooLong, messages.aiFiles.tooManyTokens(tokens, LIMITS.tokens)] : tooLong;
}

function countLines(text) {
  return text.trimEnd().split('\n').length;
}

/** Next.js generates this file. Rules added there would only reach some of the AI tools. */
function findOwnRulesInClient() {
  const file = 'client/AGENTS.md';
  const isFine = !exists(file) || NEXT_BLOCK.test(readText(file).trim());
  return isFine ? [] : [messages.aiFiles.ownRules(file)];
}

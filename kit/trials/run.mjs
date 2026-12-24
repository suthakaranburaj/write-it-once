// Runs scripted prompts against an AI tool in a project and records what it did:
// node kit/trials/run.mjs --tool claude|opencode|opencode-1 --folder <path> --prompts <file> --part <name> --name <name
// of the run>
// [--model <name>] [--home <empty folder>] [--packs <folder with skill packs, only for claude>]
// A run counts against the usage limit of whoever starts it. Logs are kept outside the repository, because they contain
// local paths.
// The project has to be outside your user folder, because Claude Code reads the rules of every parent folder.
import { spawn, spawnSync } from 'node:child_process';
import { once } from 'node:events';
import { createWriteStream, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import path from 'node:path';
import { parseArgs } from 'node:util';
import { readLog } from './read-log.mjs';

const LOGS = path.join(homedir(), 'kit-trials/logs');
const LONGEST_ANSWER_MS = 40 * 60_000;
// Only what a project needs. Everything else triggers a permission prompt that nobody answers, so it is denied.
const ALLOWED = ['Edit', 'Write', 'Read', 'Glob', 'Grep', 'Skill', 'Agent', 'Task'].concat(
  ['node', 'npm', 'npx', 'git', 'ls', 'cat', 'grep', 'curl'].map((program) => `Bash(${program} *)`),
);
const runOpencode =
  (start) =>
  ({ model, session }) =>
    [start, '--format json', ...(model ? [`--model ${model}`] : []), ...(session ? [`--session ${session}`] : [])].join(
      ' ',
    );
const COMMANDS = {
  claude: ({ model, session, packs }) =>
    [
      'npx --yes @anthropic-ai/claude-code@2.1.353 -p --output-format stream-json --verbose',
      '--strict-mcp-config --setting-sources project --permission-prompts none',
      `--allowedTools ${ALLOWED.map((rule) => `"${rule}"`).join(',')}`,
      ...(packs ? [`--plugin-dir "${packs}"`] : []),
      ...(model ? [`--model ${model}`] : []),
      ...(session ? [`--resume ${session}`] : []),
    ].join(' '),
  opencode: runOpencode('npx --yes @opencode/cli@2.6.4 run --standalone'),
  'opencode-1': runOpencode('npx --yes opencode-ai@1.19.6 run'),
};

/** A prompt file has sections "## name", each with the prompts of one session, separated by ---. */
function readPrompts(file, part) {
  const parts = readFileSync(file, 'utf8')
    .split(/^## /m)
    .slice(1)
    .map((text) => [text.slice(0, text.indexOf('\n')).trim(), text.slice(text.indexOf('\n'))]);
  const [, text] = parts.find(([name]) => name === part) ?? [];
  if (!text) throw new Error(`${file} has no part "${part}". It has: ${parts.map(([name]) => name).join(', ')}`);
  return text.split(/^---$/m).map((prompt) => prompt.trim());
}

/** Drops the settings of the session this script was started from, and uses an empty home folder if one is given. */
function getSettings(folder, home) {
  const own = Object.entries(process.env).filter(([name]) => !/^CLAUDE/.test(name));
  const places = {
    HOME: '',
    USERPROFILE: '',
    XDG_CONFIG_HOME: 'config',
    XDG_DATA_HOME: 'data',
    XDG_STATE_HOME: 'state',
  };
  const others = home ? Object.entries(places).map(([name, folder]) => [name, path.resolve(home, folder)]) : [];
  // OpenCode 1 works in the folder named by this variable, not in the one it was started from.
  return { ...Object.fromEntries([...own, ...others]), PWD: folder };
}

/** On Windows, killing only the shell would leave the AI tool running. */
function stopWithChildren(program) {
  if (process.platform === 'win32') spawnSync('taskkill', ['/PID', String(program.pid), '/T', '/F']);
  else program.kill();
}

/** The prompt is passed through stdin, so text from a prompt file never becomes part of a command. */
async function ask(prompt, { command, folder, home, log }) {
  const program = spawn(command, { cwd: folder, shell: true, env: getSettings(folder, home), windowsHide: true });
  const timer = setTimeout(() => stopWithChildren(program), LONGEST_ANSWER_MS);
  let text = '';
  program.stdout.setEncoding('utf8').on('data', (part) => {
    text += part;
    log.write(part);
  });
  program.stderr.pipe(process.stderr);
  program.stdin.end(prompt);
  await once(program, 'close');
  clearTimeout(timer);
  return text;
}

const { values } = parseArgs({
  options: Object.fromEntries(
    ['tool', 'folder', 'prompts', 'part', 'name', 'model', 'home', 'packs'].map((name) => [name, { type: 'string' }]),
  ),
});
mkdirSync(LOGS, { recursive: true });
const file = path.join(LOGS, values.name);
const log = createWriteStream(`${file}.jsonl`);
const startedAt = Date.now();
const tool = values.tool.split('-')[0];
const prompts = readPrompts(values.prompts, values.part);
let session;
let all = '';
let finished = 0;
for (const prompt of prompts) {
  const command = COMMANDS[values.tool]({ model: values.model, packs: values.packs, session });
  const text = await ask(prompt, { command, folder: path.resolve(values.folder), home: values.home, log });
  all += text;
  if (!readLog(text, tool).isFinished) {
    console.error(`Prompt ${finished + 1} of ${prompts.length} broke off, so the ones after it were not asked.`);
    break;
  }
  finished += 1;
  session ??= /"(?:session_id|sessionID)":"([\w-]+)"/.exec(text)?.[1];
  // Without a session, the next prompt would start a new chat that knows nothing.
  if (!session) break;
}
log.end();
const summary = {
  ...readLog(all, tool),
  isFinished: finished === prompts.length,
  minutes: Math.round((Date.now() - startedAt) / 6000) / 10,
};
writeFileSync(`${file}.json`, JSON.stringify(summary, null, 2));
console.log(JSON.stringify(summary, null, 2));

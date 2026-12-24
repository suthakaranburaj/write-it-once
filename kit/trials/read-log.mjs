/**
 * Reads the log of one session of an AI tool: what was loaded, opened, changed and used.
 * @returns {{ model: string, skills: string[], plugins: string[], agents: string[], openedSkills: string[], changedFiles: string[],
 *   commands: string[], denied: string[], startedAgents: number, tokens: { input: number, output: number, cacheRead: number },
 *   isFinished: boolean, answer: string }}
 */
export function readLog(text, tool) {
  const events = text.split(/\r?\n/).filter(Boolean).flatMap(parseLine);
  return READERS[tool](events);
}

/** An interrupted run can end in the middle of a line. */
function parseLine(line) {
  try {
    return [JSON.parse(line)];
  } catch {
    return [];
  }
}

const SKILL_FILE = /skills[\\/]([\w-]+)[\\/]SKILL\.md$/;
const unique = (list) => [...new Set(list)];
const getName = (one) => (typeof one === 'string' ? one : one.name);

const READERS = { claude: readClaudeLog, opencode: readOpencodeLog };

function readClaudeLog(events) {
  const start = events.find(({ type, subtype }) => type === 'system' && subtype === 'init') ?? {};
  const results = events.filter(({ type }) => type === 'result');
  const calls = events
    .filter(({ type }) => type === 'assistant')
    .flatMap(({ message }) => message.content.filter(({ type }) => type === 'tool_use'));
  const inputsOf = (...names) => calls.filter(({ name }) => names.includes(name)).map(({ input }) => input);
  // Each result holds the running total of the session, including any agents it started. `usage` leaves those out.
  const models = Object.values(results.at(-1)?.modelUsage ?? {});
  const sum = (field) => models.reduce((total, used) => total + used[field], 0);
  return {
    model: start.model ?? '',
    skills: (start.skills ?? []).map(getName),
    plugins: (start.plugins ?? []).map(getName),
    agents: (start.agents ?? []).map(getName),
    openedSkills: unique([
      ...inputsOf('Skill').map(({ skill }) => skill),
      ...inputsOf('Read').flatMap(({ file_path: file }) => SKILL_FILE.exec(file ?? '')?.[1] ?? []),
    ]),
    changedFiles: unique(
      inputsOf('Edit', 'Write', 'NotebookEdit').map((input) => input.file_path ?? input.notebook_path),
    ),
    commands: inputsOf('Bash', 'PowerShell').map(({ command }) => command),
    denied: results.flatMap(({ permission_denials: denials }) => (denials ?? []).map(({ tool_name: name }) => name)),
    startedAgents: inputsOf('Agent', 'Task').length,
    tokens: {
      input: sum('inputTokens') + sum('cacheCreationInputTokens'),
      output: sum('outputTokens'),
      cacheRead: sum('cacheReadInputTokens'),
    },
    isFinished:
      results.length > 0 && results.every(({ subtype, is_error: isError }) => subtype === 'success' && !isError),
    answer: results.at(-1)?.result ?? '',
  };
}

/**
 * Versions 1 and 2 use different names for some tools and inputs. Neither logs the model or what it has loaded. Agents
 * run in sessions of their own that don't appear in this log, so their tokens, commands and files are missing.
 */
function readOpencodeLog(events) {
  const calls = events.filter(({ type }) => type === 'tool_use').map(({ part }) => part);
  const steps = events.filter(({ type }) => type === 'step_finish').map(({ part }) => part);
  const inputsOf = (...names) =>
    calls
      .filter(({ tool, state }) => names.includes(tool) && state.status === 'completed')
      .map(({ state }) => state.input);
  const sum = (pick) => steps.reduce((total, { tokens }) => total + pick(tokens), 0);
  const getFile = ({ filePath, path }) => filePath ?? path ?? '';
  return {
    ...{ model: '', skills: [], plugins: [], agents: [] },
    openedSkills: unique([
      ...inputsOf('skill').map(({ name, id }) => name ?? id),
      ...inputsOf('read').flatMap((input) => SKILL_FILE.exec(getFile(input))?.[1] ?? []),
    ]),
    changedFiles: unique(inputsOf('edit', 'write').map(getFile)),
    commands: inputsOf('bash', 'shell').map(({ command }) => command),
    denied: calls
      .filter(({ state }) => /rule which prevents|Permission denied/.test(state.error))
      .map(({ tool }) => tool),
    startedAgents: inputsOf('task', 'subagent').length,
    tokens: {
      input: sum(({ input, cache }) => input + cache.write),
      output: sum(({ output, reasoning }) => output + reasoning),
      cacheRead: sum(({ cache }) => cache.read),
    },
    isFinished: steps.at(-1)?.reason === 'stop',
    answer: events.filter(({ type }) => type === 'text').at(-1)?.part.text ?? '',
  };
}

/** The kit's own skills. Setup removes some of them. Skills of other people are never touched. */
export const KIT_SKILLS = [
  'setup',
  'new-feature',
  'backend-standards',
  'frontend-standards',
  'database',
  'run-and-see',
  'check-my-work',
  'ml-standards',
  'handoff',
  'project-report',
  'quiz-me',
];

/** The kit's own agents. They only read. */
export const KIT_AGENTS = ['code-reviewer', 'security-checker'];

/** How each tool is told that an agent may not change anything. The first folder holds the original. */
export const AGENT_HEADERS = {
  // Antigravity. A tool with a wrong name in this list can make the agent hang.
  '.agents/agents': ({ name, description }) => [
    `name: ${name}`,
    `description: ${description}`,
    'tools:',
    '  - read_file',
    '  - send_message',
    'subagent: true',
    'mainAgent: false',
  ],
  // Claude Code. Never Bash, because a command can change files too.
  '.claude/agents': ({ name, description }) => [
    `name: ${name}`,
    `description: ${description}`,
    'tools: Read, Grep, Glob',
  ],
  // Grok Build, the former Cursor.
  '.cursor/agents': ({ name, description }) => [`name: ${name}`, `description: ${description}`, 'readonly: true'],
  // OpenCode takes the name from the file.
  '.opencode/agents': ({ description }) => [
    `description: ${description}`,
    'mode: subagent',
    'permission:',
    '  edit: deny',
    '  bash: deny',
  ],
};

// Not .env.*, because that also hides .env.example, which an agent has to read and write.
const SECRET_FILES = ['.env', '.env.local', '.env.*.local'];

/** What Claude Code may not read, and which agents the skill pack ponytail must leave alone. */
export const CLAUDE_SETTINGS = {
  deny: ['./', './server/', './client/'].flatMap((folder) => SECRET_FILES.map((file) => `Read(${folder}${file})`)),
  env: { PONYTAIL_SUBAGENT_MATCHER: `^(?!(${KIT_AGENTS.join('|')})$)` },
};

// A later rule wins in OpenCode. "*": "allow" would switch off its own question for .env files.
export const OPENCODE_RULES = { '*.env': 'deny', '*.env.*': 'deny', '*.env.example': 'allow' };

/** The old key "permission" works in OpenCode 1 and 2. OpenCode 1 doesn't start with the new one. */
export const OPENCODE_LINES = `  "permission": {
    "read": {
${Object.entries(OPENCODE_RULES)
  .map(([pattern, rule]) => `      "${pattern}": "${rule}"`)
  .join(',\n')}
    }
  }`;

export const OPENCODE_FILE = `{
  "$schema": "https://opencode.ai/config.json",
  // Keeps the AI tool from reading passwords.
${OPENCODE_LINES}
}
`;

/** The kit's own skills. Setup removes some of them. Skills from other sources are never touched. */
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

/** The kit's own agents. They are read-only. */
export const KIT_AGENTS = ['code-reviewer', 'security-checker'];

/** The front matter that makes an agent read-only in each tool. The first folder holds the originals. */
export const AGENT_HEADERS = {
  // Antigravity. An unknown tool name in this list can make the agent hang.
  '.agents/agents': ({ name, description }) => [
    `name: ${name}`,
    `description: ${description}`,
    'tools:',
    '  - read_file',
    '  - send_message',
    'subagent: true',
    'mainAgent: false',
  ],
  // Claude Code. No Bash, because a command can change files too.
  '.claude/agents': ({ name, description }) => [
    `name: ${name}`,
    `description: ${description}`,
    'tools: Read, Grep, Glob',
  ],
  // Grok Build, formerly Cursor.
  '.cursor/agents': ({ name, description }) => [`name: ${name}`, `description: ${description}`, 'readonly: true'],
  // OpenCode takes the name from the file name.
  '.opencode/agents': ({ description }) => [
    `description: ${description}`,
    'mode: subagent',
    'permission:',
    '  edit: deny',
    '  bash: deny',
  ],
};

// Not .env.*, because that would also hide .env.example, which agents have to read and edit.
const SECRET_FILES = ['.env', '.env.local', '.env.*.local'];

/** What Claude Code may not read, and which agents the ponytail pack must leave alone. */
export const CLAUDE_SETTINGS = {
  deny: ['./', './server/', './client/'].flatMap((folder) => SECRET_FILES.map((file) => `Read(${folder}${file})`)),
  env: { PONYTAIL_SUBAGENT_MATCHER: `^(?!(${KIT_AGENTS.join('|')})$)` },
};

// In OpenCode the last matching rule wins. "*": "allow" would disable its built-in prompt for .env files.
export const OPENCODE_RULES = { '*.env': 'deny', '*.env.*': 'deny', '*.env.example': 'allow' };

/** The older key "permission" works in OpenCode 1 and 2. OpenCode 1 doesn't start with the new one. */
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

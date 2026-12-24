import packs from './packs.json' with { type: 'json' };

const TOOLS = Object.keys(packs.tools);
const AGENTS = Object.values(packs.tools).map(({ agent }) => `\`${agent}\``);
const TELEMETRY_NOTE =
  '`npx skills` sends anonymous usage data. To turn that off, run this first: `$env:DISABLE_TELEMETRY = 1` in PowerShell, or `export DISABLE_TELEMETRY=1` in any other shell.';
const CHAT_NOTE = 'Lines that start with / go into the chat, each as its own message.';
const OPENCODE_NOTE = 'goes into `opencode.jsonc`, inside the outer { }. In OpenCode 2 the word is `plugins`.';

/**
 * Returns the command that adds a skill to a project. The version is pinned, and files are copied because symlinks need
 * admin rights on Windows.
 */
export function getInstallCommand({ source, version }, skill, agent) {
  return `npx ${packs.installer} add ${source}@${version} --skill ${skill} --agent ${agent} --copy -y`;
}

/** Returns the lines that install both packs in one tool. OpenCode needs a single line in its config for both. */
export function listPackCommands(tool) {
  const ways = packs.packs.map((pack) => ({ pack, way: pack.commands[tool] }));
  if (tool === 'opencode') return [`"plugin": [${ways.map(({ way }) => JSON.stringify(way.plugin)).join(', ')}]`];
  return ways.flatMap(({ pack, way }) =>
    way === 'npx' ? [getInstallCommand(pack, '"*"', packs.tools[tool].agent)] : way,
  );
}

/** Returns the official skills that fit the chosen stack. */
export const listFittingSkills = ({ hasFrontend, database }) =>
  packs.skills.filter(({ fits }) => (fits.frontend ? hasFrontend : fits.databases.includes(database)));

/** Describes the packs and the given skills with their token cost, as a list. */
export const explainPacks = (skills) =>
  [...packs.packs, ...skills].map(
    ({ name, adds, startTokens }) => `- ${name}: ${adds}. About ${startTokens.toLocaleString('en-US')} tokens.`,
  );

/** Explains how to install the two packs in each tool. */
function explainPackCommands() {
  return [
    'How to install the two packs in each AI tool:',
    '',
    ...TOOLS.map((tool) => {
      const commands = listPackCommands(tool).map((command) => `\`${command}\``);
      const end = { 'claude-code': `. ${CHAT_NOTE}`, opencode: ` ${OPENCODE_NOTE}` }[tool] ?? '';
      return `- ${packs.tools[tool].title}: ${commands.join(', then ')}${end}`;
    }),
  ];
}

/** Explains how to install everything, as Markdown. */
export function explainAllTools(skills) {
  return [
    ...explainPackCommands(),
    '',
    `How to install the official skills. Replace \`<tool>\` with one of ${AGENTS.join(', ')}:`,
    '',
    '```text',
    ...skills.map((skill) => getInstallCommand(skill, skill.name, '<tool>')),
    '```',
    '',
    TELEMETRY_NOTE,
  ];
}

/** Returns the install lines for one tool, for the summary at the end of setup. */
function explainOneTool(tool) {
  const { title } = packs.tools[tool];
  const commands = listPackCommands(tool);
  return [
    `The two packs in ${title}:`,
    ...commands.map((command) => `  ${command}`),
    ...(commands.some((command) => command.startsWith('/')) ? [CHAT_NOTE] : []),
    ...(tool === 'opencode' ? [`This line ${OPENCODE_NOTE}`] : []),
  ];
}

/**
 * Returns the remaining steps after setup. `emptySettings` holds names, never values. Without its own repository the
 * project may sit inside another one, and a commit would include that repository's files.
 */
export function nextSteps({ answers, tool, emptySettings, hasRepository }) {
  const steps = [
    ...(emptySettings.length > 0
      ? [`Fill in these lines in .env: ${emptySettings.join(', ')}. README.md shows how, under "Settings".`]
      : []),
    'Start the project: node scripts/start.mjs',
    ...(answers.hasTests && answers.database !== 'mongodb'
      ? ['Create the test database: node scripts/start.mjs --test-db']
      : []),
    ...(hasRepository ? ['Commit this state: git add --all, then git commit -m "chore: set up the project"'] : []),
    'Optional: add these two skill packs. The project works without them. The token counts are per chat:',
  ];
  return [
    'What is left:',
    ...steps.map((step, index) => `${index + 1}. ${step}`),
    '',
    ...explainPacks([]),
    '',
    ...(tool ? explainOneTool(tool) : explainPackCommands()),
    TELEMETRY_NOTE,
    '',
    'More skills that fit this project are in README.md, under "Skill packs".',
  ];
}

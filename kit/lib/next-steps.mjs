import packs from './packs.json' with { type: 'json' };

const TOOLS = Object.keys(packs.tools);
const AGENTS = Object.values(packs.tools).map(({ agent }) => `\`${agent}\``);
const TELEMETRY_NOTE =
  '`npx skills` sends anonymous usage numbers. To stop that, run this first: `$env:DISABLE_TELEMETRY = 1` in PowerShell, or `export DISABLE_TELEMETRY=1` in another terminal.';
const CHAT_NOTE = 'Lines that start with / go into the chat, each as a message of its own.';
const OPENCODE_NOTE = 'goes into `opencode.jsonc`, inside the outer { }. In OpenCode 2 the word is `plugins`.';

/** Gives the command that puts a skill into a project. The version is fixed, and links would need admin rights. */
export function getInstallCommand({ source, version }, skill, agent) {
  return `npx ${packs.installer} add ${source}@${version} --skill ${skill} --agent ${agent} --copy -y`;
}

/** Gives the lines that install both packs in one tool. In OpenCode one line of its settings names both. */
export function listPackCommands(tool) {
  const ways = packs.packs.map((pack) => ({ pack, way: pack.commands[tool] }));
  if (tool === 'opencode') return [`"plugin": [${ways.map(({ way }) => JSON.stringify(way.plugin)).join(', ')}]`];
  return ways.flatMap(({ pack, way }) =>
    way === 'npx' ? [getInstallCommand(pack, '"*"', packs.tools[tool].agent)] : way,
  );
}

/** Gives the official skills that fit the answers, and only those. */
export const listFittingSkills = ({ hasFrontend, database }) =>
  packs.skills.filter(({ fits }) => (fits.frontend ? hasFrontend : fits.databases.includes(database)));

/** Says what the packs and the given skills do and what they cost, as a list. */
export const explainPacks = (skills) =>
  [...packs.packs, ...skills].map(
    ({ name, adds, startTokens }) => `- ${name}: ${adds}. About ${startTokens.toLocaleString('en-US')} tokens.`,
  );

/** Explains how to install the two packs in each tool. */
function explainPackCommands() {
  return [
    'For each AI tool, the two packs:',
    '',
    ...TOOLS.map((tool) => {
      const commands = listPackCommands(tool).map((command) => `\`${command}\``);
      const end = { 'claude-code': `. ${CHAT_NOTE}`, opencode: ` ${OPENCODE_NOTE}` }[tool] ?? '';
      return `- ${packs.tools[tool].title}: ${commands.join(', then ')}${end}`;
    }),
  ];
}

/** Explains how to install them all, as Markdown for a README. */
export function explainAllTools(skills) {
  return [
    ...explainPackCommands(),
    '',
    `The official skills, with ${AGENTS.join(', ')} for \`<tool>\`:`,
    '',
    '```text',
    ...skills.map((skill) => getInstallCommand(skill, skill.name, '<tool>')),
    '```',
    '',
    TELEMETRY_NOTE,
  ];
}

/** Gives the lines to type in one tool, for the text at the end of setup. */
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
 * Says what is left to do after setup. `emptySettings` are names and never values. Without a repository of its own,
 * the project may be inside another one, and a commit would save the files of that one.
 */
export function nextSteps({ answers, tool, emptySettings, hasRepository }) {
  const steps = [
    ...(emptySettings.length > 0
      ? [`Fill in these lines in .env: ${emptySettings.join(', ')}. README.md shows how, under "Settings".`]
      : []),
    'Start the project: node scripts/start.mjs',
    ...(answers.hasTests && answers.database !== 'mongodb'
      ? ['Make the second database, the one for the tests: node scripts/start.mjs --test-db']
      : []),
    ...(hasRepository
      ? ['Save this state in Git: git add --all, and then: git commit -m "chore: set up the project"']
      : []),
    'If you like, add these two skill packs. The project works without them. The numbers are for each chat:',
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

// Running "git init" inside another repository would hide these files from it.
const NOT_A_REPOSITORY =
  'This folder is not the root of a Git repository. If the project has no repository yet, run: git init';

const toThousands = (count) => count.toLocaleString('en-US');

/** Every message the scripts print. */
export const messages = {
  notInstalled: (tool) => `${tool} is not installed. Run: npm install`,
  outOfDate: (file, command) => `${file} is out of date. Run: ${command}`,
  undescribedHelpers: (helpers) =>
    `These shared helpers need a JSDoc comment with a description and a line "@words" with 2 to 5 search words: ${helpers.join(', ')}`,
  unknownLibraryHelpers: (library, names) =>
    `${library} doesn't export ${names.join(', ')}. Fix it in scripts/lib/library-helpers.json.`,
  moreLines: (count) => `... and ${count} more lines`,
  sameAgain: 'The same error again.',

  startUsage: (problem) => `${problem}\nUsage: node scripts/start.mjs [--background | --stop | --seed | --test-db]`,
  onlyOneOption: "These options can't be combined.",
  setupFirst:
    'This is still a fresh copy of the kit, and the checks only work after setup. Type "setup" in your AI tool, or run: node kit/setup.mjs',
  packagesMissing: 'The packages of this project are missing or out of date. Run: npm install',
  settingsMissing: (names) =>
    `Fill in these lines in .env: ${names.join(', ')}\nThe comments in .env.example explain them.`,
  portTaken: ({ setting, port, owner }) =>
    `Port ${port} is already in use by ${owner ? `the project "${owner}"` : 'another program'}. Stop it, or change ${setting} in .env.`,
  wrongPort: (name) => `${name} in .env must be a number from 1 to 65535.`,
  serverDown: (name) =>
    `"${name}" is running in the background, but its server doesn't respond. The reason is at the end of .run/start.log.\n` +
    'Fix it and save the file, or stop the project: node scripts/start.mjs --stop',
  scriptFailed: {
    'database:update': 'The database could not be updated.',
    'database:seed': 'The example data could not be added.',
    'database:test': 'The test database could not be created.',
  },

  starting: (name) => `Starting "${name}" ...`,
  running: ({ name, website, docs, howToStop }) =>
    [
      `"${name}" is running.`,
      ...(website ? [`  Website:  ${website}`] : []),
      `  API docs: ${docs}`,
      `  Stop it:  ${howToStop}`,
      '  Full log: .run/',
    ].join('\n'),
  stopWithKeys: 'Ctrl+C',
  stopWithCommand: 'node scripts/start.mjs --stop',
  alreadyRunning: ({ name, website, docs }) =>
    [`"${name}" is already running.`, ...(website ? [`  Website:  ${website}`] : []), `  API docs: ${docs}`].join('\n'),
  alreadyStarting: (name) => `"${name}" is already starting. Give it a moment.`,
  onlyWebsite: ({ website, command }) =>
    `The website of this project is still running from an earlier start: ${website}\nStop it, then start again: ${command}`,
  onlyServer: (port) =>
    `The server of this project is still running on port ${port}, but the website isn't. Stop it where you started it, then start again.`,
  noAnswer: "The project still doesn't respond. Check .run/server.log and .run/frontend.log.",
  crashed: (count, most) => `The server crashed and is restarting (${count} of ${most}).`,
  crashedTooOften: (count) =>
    `The server crashed ${count} times in a row. Fix the error above and save the file, and it will restart.`,
  websiteEnded:
    'The website stopped unexpectedly, so everything is shutting down. Check .run/frontend.log, then start again.',
  stopped: 'Stopped.',
  notStopped: 'The project did not stop within 30 seconds. Try again.',
  checkUsage: (problem) =>
    `${problem}\nUsage: node scripts/check.mjs [--staged | --commit-message <file> | --changes | --unused]`,
  checksPassed: (count) => (count === 1 ? 'The check passed.' : `All ${count} checks passed.`),
  lastStep:
    'Last step before you call a feature done: use the skill ponytail-review on the whole change, if it is installed, and fix what it finds. Remove every field, option and function that nothing reads, even if the plan names it, and say what you removed.',
  checksFailed: (names) => `Not finished yet. Correct this first: ${names}`,
  needsGit: `This needs Git. ${NOT_A_REPOSITORY}`,
  withoutGit: `Skipping the checks of commits and changes. ${NOT_A_REPOSITORY}`,
  withoutTestDatabase:
    'Skipping the tests that need a database. To turn them on, run this once: node scripts/start.mjs --test-db',
  toolBroke: (tool, exitCode) =>
    `${tool} crashed (exit code ${exitCode}), so this check has no result. Try again. If it keeps happening, run: npm install`,
  notFormatted: 'These files are not formatted. Run: npm run format',
  copied: (folder) => `The same code is in two places in ${folder}. Write it once and use it in both:`,
  secretFound:
    'These files contain a password or a key. Move it to .env, and replace it with a new one if it was ever pushed:',
  secretFile: (file) =>
    `${file} contains passwords and must not be in Git. Remove it from Git, the file itself stays: git rm --cached "${file}"`,
  badMessage: (line) => `This commit message doesn't say what kind of change it is: ${line}`,
  goodMessage:
    'Use this format: "feat: add a search to the notes". Other types: fix, docs, style, refactor, test, chore.',
  changeMessage:
    'If it is the newest commit and not pushed yet, run this with your own message: git commit --amend --message="feat: add a search to the notes". Otherwise ask first, because this rewrites the history.',
  weakened: (file) => `${file} has a new .skip or .only, so some tests no longer run. Fix the test, or ask about it.`,
  names: {
    notKebab: (file, better) => `${file}: file names are in kebab-case. Rename it to ${better}`,
    index: (file) => `${file}: the client has no index files, because they slow pages down. Import the file directly.`,
    otherFeature: (file, feature) =>
      `${file}: files of this feature start with its name, for example ${feature}.service.ts`,
  },
  settings: {
    notListed: (name, file) =>
      `${name} is used in ${file} but missing from .env.example. Add it there, with a comment above it.`,
    unused: (name) => `${name} is in .env.example, but nothing uses it. Remove it.`,
    noNote: (name) => `${name} has no comment in .env.example. Explain it in the line above.`,
    neverPublic: (name) => `${name}: anyone can read this in the browser. Remove NEXT_PUBLIC_ and use it in server/.`,
    needsReason: (name) =>
      `${name}: anyone can read this in the browser. A secret belongs in server/, without NEXT_PUBLIC_.\n` +
      'If it is meant for the browser, add this line right above it in .env.example:\n' +
      '# public: <why it is safe in the browser>',
  },
  notices: {
    title: 'Review these changes. They may be fine, but they can also hide a mistake:',
    deletedTest: (file) => `Deleted test: ${file}`,
    changedTest: (file) => `Changed test: ${file}`,
    deletedSettings: (file) => `Deleted check settings: ${file}`,
    deletedSource: (file) => `Deleted: ${file}`,
    checkSettings: (file) => `Changed check settings: ${file}`,
  },
  review: {
    title: (time, commit) =>
      `# What changed\n\nWritten on ${time} by node scripts/check.mjs --changes. Last commit: ${commit}`,
    asked: 'What was asked',
    files: 'Files',
    changed: 'Diff',
    nothing: 'Nothing has changed.',
    before: (file) => `before: ${file}`,
    written: (file) => `The changes are in ${file}.`,
  },

  aiFiles: {
    old: (places, command) =>
      `These generated copies are out of date: ${places.join(', ')}. If you edited one of them, make that change in .agents/ first, where the originals are, or it will be lost. Then run: ${command}`,
    noHeader: (file) =>
      `${file} needs front matter between two --- lines, with "name: ..." and "description: ...". Put the description in double quotes.`,
    tooManyLines: (file, count, most) =>
      `${file} has ${count} lines, but the limit is ${most}. Move long parts into a file next to it.`,
    tooManyTokens: (count, most) =>
      `AGENTS.md and the names and descriptions of the skills and agents take about ${toThousands(count)} tokens. They load in every session, so the limit is ${toThousands(most)}.`,
    notJson: (file, reason) => `${file} is not valid JSON, so nothing was written to it. Fix it: ${reason}`,
    opencode: (lines) =>
      `opencode.jsonc no longer keeps the AI tool away from .env. Add this inside the outer { }, or complete what is there. No later rule may allow more:\n${lines}`,
    ownRules: (file) =>
      `${file} belongs to Next.js, and some AI tools never read it. Put your own rules in the AGENTS.md at the root.`,
  },

  nothingInBackground: 'Nothing was started with --background, so there is nothing to stop.',
};

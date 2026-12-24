// "git init" inside of another repository would hide these files from it.
const NOT_A_REPOSITORY =
  'This folder is not the main folder of a Git repository. If the project is in no repository yet, run: git init';

const toThousands = (count) => count.toLocaleString('en-US');

/** Everything that the scripts print. */
export const messages = {
  notInstalled: (tool) => `${tool} is not installed. Run: npm install`,
  outOfDate: (file, command) => `${file} is out of date. Run: ${command}`,
  undescribedHelpers: (helpers) =>
    `These shared helpers need a description in /** ... */ with a line "@words" and 2 to 5 search words: ${helpers.join(', ')}`,
  unknownLibraryHelpers: (library, names) =>
    `${library} has no ${names.join(', ')}. Correct it in scripts/lib/library-helpers.json.`,
  moreLines: (count) => `... and ${count} more lines`,
  sameAgain: 'The same error again.',

  startUsage: (problem) =>
    `${problem}\nUse one of these: node scripts/start.mjs [--background | --stop | --seed | --test-db]`,
  onlyOneOption: "These options don't work together.",
  setupFirst:
    'This is still the fresh copy of the kit, and the checks work after setup. Type "setup" in your AI tool, or run: node kit/setup.mjs',
  packagesMissing: 'The packages of this project are not installed, or they are old. Run: npm install',
  settingsMissing: (names) =>
    `Fill in these lines in .env: ${names.join(', ')}\nWhat they mean is written above them in .env.example.`,
  portTaken: ({ setting, port, owner }) =>
    `Port ${port} is used by ${owner ? `the project "${owner}"` : 'another program'}. Stop it, or change ${setting} in .env.`,
  wrongPort: (name) => `${name} in .env has to be a number from 1 to 65535.`,
  serverDown: (name) =>
    `"${name}" runs in the background, but its server doesn't answer. The reason is at the end of .run/start.log.\n` +
    'Correct it and save the file. Or stop the project: node scripts/start.mjs --stop',
  scriptFailed: {
    'database:update': 'The database could not be updated.',
    'database:seed': 'The example data could not be added.',
    'database:test': 'The database for the tests could not be made.',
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
  alreadyStarting: (name) => `"${name}" is already starting. Wait a moment.`,
  onlyWebsite: ({ website, command }) =>
    `The website of this project still runs from an earlier start: ${website}\nStop it, and then start again: ${command}`,
  onlyServer: (port) =>
    `The server of this project still runs on port ${port}, but the website doesn't. Stop it where you started it, and then start again.`,
  noAnswer: "The project still doesn't answer. Look into .run/server.log and .run/frontend.log.",
  crashed: (count, most) => `The server crashed and starts again (${count} of ${most}).`,
  crashedTooOften: (count) =>
    `The server crashed ${count} times in a row. Correct the error above and save the file. Then it starts again by itself.`,
  websiteEnded: 'The website ended by itself, so everything stops. Look into .run/frontend.log, and then start again.',
  stopped: 'Stopped.',
  notStopped: 'It did not stop within 30 seconds. Try it again.',
  checkUsage: (problem) =>
    `${problem}\nUse one of these: node scripts/check.mjs [--staged | --commit-message <file> | --changes | --unused]`,
  checksPassed: (count) => (count === 1 ? 'The check passed.' : `All ${count} checks passed.`),
  checksFailed: (names) => `Not finished yet. Correct this first: ${names}`,
  needsGit: `This needs Git. ${NOT_A_REPOSITORY}`,
  withoutGit: `The checks of commits and changes are left out. ${NOT_A_REPOSITORY}`,
  withoutTestDatabase:
    'The tests with a database are left out. To turn them on, run once: node scripts/start.mjs --test-db',
  toolBroke: (tool, exitCode) =>
    `${tool} broke (exit code ${exitCode}), so nobody knows whether this is right. Try again. If it stays, run: npm install`,
  notFormatted: 'These files are not formatted. Run: npm run format',
  copied: (folder) => `The same code is in two places in ${folder}. Write it once and use it in both:`,
  secretFound: 'A password or a key is in these files. Put it into .env, and make a new one if it was ever pushed:',
  secretFile: (file) =>
    `${file} holds passwords and must not be in Git. Take it out, the file itself stays: git rm --cached "${file}"`,
  badMessage: (line) => `This commit message doesn't say what kind of change it is: ${line}`,
  goodMessage:
    'Write it like this: "feat: add a search to the notes". Other kinds: fix, docs, style, refactor, test, chore.',
  changeMessage:
    'Is it the newest commit, and not pushed yet? Run this with your own words: git commit --amend --message="feat: add a search to the notes". Otherwise ask first, because that changes the history.',
  weakened: (file) => `${file} has a new .skip or .only, so some tests don't run. Repair the test, or ask about it.`,
  names: {
    notKebab: (file, better) => `${file}: names are in kebab-case. Call it ${better}`,
    index: (file) => `${file}: the client has no index files, because they make pages slow. Import the file itself.`,
    otherFeature: (file, feature) =>
      `${file}: files of this feature start with its name, for example ${feature}.service.ts`,
  },
  settings: {
    notListed: (name, file) =>
      `${name} is used in ${file}, but it is missing in .env.example. Add it with a comment above.`,
    unused: (name) => `${name} is in .env.example, but nothing uses it. Delete it there.`,
    noNote: (name) => `${name} has no comment in .env.example. Say in the line above what it is for.`,
    neverPublic: (name) =>
      `${name}: everybody can read this in the browser. Take NEXT_PUBLIC_ away and use it in server/.`,
    needsReason: (name) =>
      `${name}: everybody can read this in the browser. A secret key belongs into server/, without NEXT_PUBLIC_.\n` +
      'If it is made for the browser, write this line right above it in .env.example:\n' +
      '# public: <why it is safe in the browser>',
  },
  notices: {
    title: 'Please look at these changes. They can be right, but they can also hide a mistake:',
    deletedTest: (file) => `Deleted test: ${file}`,
    changedTest: (file) => `Changed test: ${file}`,
    deletedSettings: (file) => `Deleted settings of the checks: ${file}`,
    deletedSource: (file) => `Deleted: ${file}`,
    checkSettings: (file) => `Changed settings of the checks: ${file}`,
  },
  review: {
    title: (time, commit) =>
      `# What changed\n\nWritten on ${time} by node scripts/check.mjs --changes. Last commit: ${commit}`,
    asked: 'What was asked',
    files: 'Files',
    changed: 'The changes themselves',
    nothing: 'Nothing has changed.',
    before: (file) => `before: ${file}`,
    written: (file) => `The changes are in ${file}.`,
  },

  aiFiles: {
    old: (places, command) =>
      `These copies are old: ${places.join(', ')}. Did you change one of them? Make that change in .agents/ first, where the originals are, or it gets lost. Then run: ${command}`,
    noHeader: (file) =>
      `${file} needs a header between two lines with ---, with "name: ..." and "description: ...". The description stands in double quotes.`,
    tooManyLines: (file, count, most) =>
      `${file} has ${count} lines, and at most ${most} are allowed. Put long parts into a file beside it.`,
    tooManyTokens: (count, most) =>
      `AGENTS.md and the names and descriptions of the skills and agents need about ${toThousands(count)} tokens. They load in every session, so at most ${toThousands(most)} are allowed.`,
    notJson: (file, reason) => `${file} is not valid JSON, so nothing was written into it. Repair it: ${reason}`,
    opencode: (lines) =>
      `opencode.jsonc doesn't keep the AI tool away from .env any more. Add this inside the outer { }, or complete what is there. No rule that allows more may stand after them:\n${lines}`,
    ownRules: (file) =>
      `${file} belongs to Next.js, and some AI tools never read it. Put your own rules into AGENTS.md in the main folder.`,
  },

  nothingInBackground: 'Nothing was started with --background, so there is nothing to stop.',
};

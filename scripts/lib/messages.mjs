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
  packagesMissing: 'The packages of this project are not installed, or they are old. Run: npm install',
  settingsMissing: (names) =>
    `Fill in these lines in .env: ${names.join(', ')}\nWhat they mean is written above them in .env.example.`,
  portTaken: ({ setting, port, owner }) =>
    `Port ${port} is used by ${owner ? `the project "${owner}"` : 'another program'}. Stop it, or change ${setting} in .env.`,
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
  nothingInBackground: 'Nothing was started with --background, so there is nothing to stop.',
};

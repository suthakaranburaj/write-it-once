const MOST_FILES = 10;

function listFiles(files) {
  const shown = files.slice(0, MOST_FILES).map((file) => `  ${file}`);
  return [...shown, ...(files.length > MOST_FILES ? [`  and ${files.length - MOST_FILES} more`] : [])].join('\n');
}

/** Everything that setup prints. */
export const setupMessages = {
  wrongOptions: (problems) => `Setup did not start. Correct this:\n${problems.map((line) => `  ${line}`).join('\n')}`,
  missing: (name, choices) => `--${name} is missing${choices ? `: ${choices.join(' or ')}` : ''}`,
  wrongChoice: (name, value, choices) => `--${name} can't be "${value}". Use ${choices.join(' or ')}`,
  wrongName: '--name needs 1 to 60 letters, digits, spaces or the signs . _ & - and it starts with a letter or a digit',
  namesMissing: '--licence-names is missing: with --licence yes, the licence needs at least one name',
  unknownOption: (name) => `--${name} is not known`,
  wordWithoutOption: (word) => `"${word}" belongs to no option. Put a text with spaces in quotes`,

  folderName: (folder) =>
    `npm can't work in a folder with & or % in its path. Rename it, and then run the same command again: ${folder}`,
  askForGit:
    'This folder has no Git history yet. Run the same command again with one of these:\n' +
    '  --git start   starts Git and saves the untouched kit first (recommended)\n' +
    '  --git none    goes on without Git. Then nothing checks a commit, and setup cannot be undone',
  gitMissing:
    'Git is not installed. Install it from https://git-scm.com and run the same command again, or use --git none.',
  authorMissing:
    'Git needs your name and email once for this computer. Nothing was changed. Run these two with your own, and then the same command again:\n' +
    '  git config --global user.name "Your Name"\n' +
    '  git config --global user.email "you@example.com"\n' +
    'Both can be seen by everybody who sees the project. GitHub gives a hidden address for this: https://github.com/settings/emails',
  gitFailed: (step, problem) => `Git could not do "git ${step}". The reason:\n${problem}`,
  withoutGit:
    'Git checks are off, because this folder is no Git repository. To turn them on: git init, then npm install',

  ownHistory:
    'Your project has a Git history of its own now, without the one of the kit. To put it on GitHub, make an empty repository there, and then: git remote add origin <its address>',

  addressOfTheKit:
    'This folder still has the address of the kit on GitHub. Before your first git push, make an empty repository of your own there, and then: git remote set-url origin <its address>',

  uncommitted: (files) =>
    `These files are changed but not committed, so setup stopped before it changed anything:\n${listFiles(files)}\nCommit them or undo the change. Then run the same command again.`,
  wouldBeLost: (files) =>
    `You have changed these files, and with these answers setup would write over them or remove them. So it stopped before it changed anything:\n${listFiles(files)}\nCopy your changes to another place, and put the files of the kit back. Then run the same command again, and add your changes to the new files.`,
  changedSinceLastRun: (files, hasGit) =>
    `These files were changed after the last run of setup, which did not finish:\n${listFiles(files)}\n${
      hasGit ? 'Commit them, or undo the change.' : 'Copy what you need to another place, and then delete them.'
    } Then run the same command again.`,
  otherAnswers:
    'The last run was nearly done, with other answers. Run it with the same ones again, or take a fresh copy of the kit.',

  step: {
    files: 'Writing the files of your project ...',
    packages: 'Installing the packages. This takes a few minutes ...',
    written: 'Writing the lists that come from the code ...',
    browser: 'No Chrome or Edge is here, so a browser is fetched for the tests ...',
    cleanUp: 'Removing what only the kit needed ...',
  },
  stepFailed:
    'Setup is not finished. The reason is above. Correct it, and then run the same command again. It goes on and loses nothing.',
  noInternet: 'Often it is the internet connection.',
  browserFailed: 'The browser could not be fetched. Setup goes on. Try it later: npx playwright install chromium',
  kitLeft: 'Everything works, but the folder kit/ could not be deleted. Close what uses it, and delete it by hand.',
  done: (name) => `"${name}" is ready.`,
};

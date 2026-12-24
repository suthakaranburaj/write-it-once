const MOST_FILES = 10;

function listFiles(files) {
  const shown = files.slice(0, MOST_FILES).map((file) => `  ${file}`);
  return [...shown, ...(files.length > MOST_FILES ? [`  and ${files.length - MOST_FILES} more`] : [])].join('\n');
}

/** Every message that setup prints. */
export const setupMessages = {
  wrongOptions: (problems) => `Setup did not start. Fix this:\n${problems.map((line) => `  ${line}`).join('\n')}`,
  missing: (name, choices) => `--${name} is missing${choices ? `: ${choices.join(' or ')}` : ''}`,
  wrongChoice: (name, value, choices) => `--${name} can't be "${value}". Use ${choices.join(' or ')}`,
  wrongName:
    '--name needs 1 to 60 characters: letters, digits, spaces or . _ & - and it has to start with a letter or a digit',
  namesMissing: '--licence-names is missing: with --licence yes, the licence needs at least one name',
  unknownOption: (name) => `--${name} is not an option of setup`,
  wordWithoutOption: (word) => `"${word}" doesn't belong to an option. Put text with spaces in quotes`,

  folderName: (folder) =>
    `npm can't work in a folder with & or % in its path. Rename it, then run the same command again: ${folder}`,
  askForGit:
    'This folder has no Git history yet. Run the same command again with one of these:\n' +
    '  --git start   creates a repository and commits the untouched kit first (recommended)\n' +
    '  --git none    continues without Git. Commits are not checked, and setup cannot be undone',
  gitMissing:
    'Git is not installed. Install it from https://git-scm.com and run the same command again, or use --git none.',
  authorMissing:
    'Git needs your name and email once on this computer. Nothing has been changed. Run these two commands with your own details, then the same command again:\n' +
    '  git config --global user.name "Your Name"\n' +
    '  git config --global user.email "you@example.com"\n' +
    'Everyone who can see the project can see both. GitHub offers a private address for this: https://github.com/settings/emails',
  gitFailed: (step, problem) => `"git ${step}" failed. The reason:\n${problem}`,
  withoutGit:
    'The Git checks are off, because this folder is not a Git repository. To turn them on: git init, then npm install',

  ownHistory:
    "Your project now has its own Git history, without the kit's. To put it on GitHub, create an empty repository there, then run: git remote add origin <its URL>",

  addressOfTheKit:
    "This folder still points to the kit's repository on GitHub. Before your first git push, create an empty repository of your own there, then run: git remote set-url origin <its URL>",

  uncommitted: (files) =>
    `These files have uncommitted changes, so setup stopped before it changed anything:\n${listFiles(files)}\nCommit or undo the changes, then run the same command again.`,
  wouldBeLost: (files) =>
    `You have changed these files, and with these answers setup would overwrite or delete them. It stopped before it changed anything:\n${listFiles(files)}\nCopy your changes somewhere else and restore the original files. Then run the same command again and add your changes to the new files.`,
  changedSinceLastRun: (files, hasGit) =>
    `These files were changed after the last run of setup, which did not finish:\n${listFiles(files)}\n${
      hasGit ? 'Commit or undo the changes.' : 'Copy what you need somewhere else, then delete them.'
    } Then run the same command again.`,
  otherAnswers:
    'The last run was almost done, but with different answers. Use the same ones again, or start from a fresh copy of the kit.',

  step: {
    files: 'Writing your project files ...',
    packages: 'Installing the packages. This can take a few minutes ...',
    written: 'Generating the files that come from the code ...',
    browser: 'No Chrome or Edge found. Downloading a browser for the tests ...',
    cleanUp: 'Removing what only the kit needed ...',
  },
  stepFailed:
    'Setup is not finished. The reason is above. Fix it, then run the same command again. It continues where it stopped, and nothing is lost.',
  noInternet: 'The usual cause is the internet connection.',
  browserFailed:
    'The browser could not be downloaded. Setup continues without it. Try again later: npx playwright install chromium',
  kitLeft:
    'Everything works, but the folder kit/ could not be deleted. Close whatever is using it, then delete it by hand.',
  done: (name) => `"${name}" is ready.`,
};

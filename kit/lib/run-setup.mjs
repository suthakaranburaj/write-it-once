import { createHash } from 'node:crypto';
import { existsSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { rm } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { isDeepStrictEqual } from 'node:util';
import { getBackgroundState, stopBackground } from '../../scripts/lib/background.mjs';
import { EXIT_CODES } from '../../scripts/lib/exit-codes.mjs';
import { readSettings } from '../../scripts/lib/settings-file.mjs';
import { readProjectFiles } from './assemble.mjs';
import { hasAddressOfTheKit, readGitState, restartHistory, startRepository } from './git-state.mjs';
import { nextSteps } from './next-steps.mjs';
import { readAnswers } from './read-answers.mjs';
import { keepOwnWork, readFileList } from './ready-project.mjs';
import { isRemovedBySetup, removeLeftovers, removeUnused } from './remove-unused.mjs';
import { runSteps } from './run-steps.mjs';
import { setupMessages as messages } from './setup-messages.mjs';
import { writeProjectFiles } from './write-project-files.mjs';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const KIT_FOLDER = path.join(ROOT, 'kit');
// What an interrupted run leaves for the next one: the answers, and hashes of the files it wrote.
const STATE_FILE = 'kit/.setup-state.json';
const NEW_STATE_FILE = `${STATE_FILE}.new`;
// npm and the scripts regenerate these, and they preserve what a user added to the AI tools' settings.
const WRITTEN_AGAIN =
  /^(?:package-lock\.json|docs\/helpers\.md|client\/src\/types\/api\.ts|opencode\.jsonc|\.(?:claude|cursor|opencode)\/.*)$/;
const PRETTIER = 'node_modules/prettier/bin/prettier.cjs';
const BREAKS_NPM = /[&%]/;
const ADDRESS = 'DATABASE_URL';

/** Runs the whole setup and returns its exit code. */
export async function runSetup(args) {
  const { problems, git, tool, hasInstall, answers } = readAnswers(args, path.basename(ROOT));
  if (problems.length > 0) return stop(messages.wrongOptions(problems), EXIT_CODES.cannotStart);
  if (BREAKS_NPM.test(ROOT)) return stop(messages.folderName(ROOT));

  const gitState = readGitState(ROOT);
  if (!gitState.hasCommit && !git) return stop(messages.askForGit, EXIT_CODES.cannotStart);
  const startsGit = !gitState.hasCommit && git === 'start';
  if (startsGit && !gitState.isInstalled) return stop(messages.gitMissing);
  if ((startsGit || gitState.isUntouchedClone) && !gitState.hasAuthor) return stop(messages.authorMissing);

  const lastRun = readLastRun();
  const changed = findForeignChanges(gitState, lastRun);
  if (changed.length > 0) {
    return stop(lastRun ? messages.changedSinceLastRun(changed, gitState.hasCommit) : messages.uncommitted(changed));
  }
  if (lastRun?.isCleaningUp && !isDeepStrictEqual(lastRun.answers, answers)) return stop(messages.otherAnswers);
  const files = await readProjectFiles({ kitFolder: KIT_FOLDER, answers });
  const { kept, lost } = await keepOwnWork(ROOT, files, lastRun?.kept);
  if (lost.length > 0) return stop(messages.wouldBeLost(lost));

  try {
    if (startsGit) startRepository(ROOT);
    if (gitState.isUntouchedClone) restartHistory(ROOT);
    await makeProject({ answers, files, kept, hasInstall, lastRun });
  } catch (error) {
    return stop(`${error.message}\n${messages.stepFailed}`.trimStart());
  }
  if (!gitState.hasCommit && !startsGit) console.log(messages.withoutGit);
  if (gitState.isUntouchedClone) console.log(messages.ownHistory);
  if (hasAddressOfTheKit(ROOT)) console.log(messages.addressOfTheKit);
  console.log(`\n${messages.done(answers.name)}\n`);
  const hasRepository = gitState.hasCommit || startsGit;
  console.log(nextSteps({ answers, tool, emptySettings: listEmptySettings(answers), hasRepository }).join('\n'));
  return EXIT_CODES.done;
}

function stop(text, exitCode = EXIT_CODES.failed) {
  console.error(text);
  return exitCode;
}

/** A .env created by the ready project still points to an SQLite file. */
function listEmptySettings({ database }) {
  const { missing, getValue } = readSettings(ROOT);
  const isOld = database !== 'sqlite' && getValue(ADDRESS).startsWith('file:');
  return isOld ? [ADDRESS, ...missing] : missing;
}

async function makeProject({ answers, files, kept, hasInstall, lastRun }) {
  console.log(messages.step.files);
  const example = files.get('.env.example');
  // An existing .env may be the user's own, so it never counts as written by setup.
  const lastMarks = { '.env': [], ...lastRun?.marks };
  const state = { answers, kept, marks: addMarks(lastMarks, new Map([...files, ['.env', example]])) };
  const isOwnSettingsFile = existsSync(path.join(ROOT, '.env')) && !isFromLastRun('.env', lastRun) && !isOnlyExample();
  saveState(state);
  // On Windows, npm can't replace files that a running process has open.
  if (getBackgroundState(ROOT)) await stopBackground(ROOT);
  await removeLeftovers(ROOT, answers);
  await writeProjectFiles(ROOT, files, readFileList(ROOT));
  // Handled separately, because anything the user typed here must never be overwritten or removed.
  if (!isOwnSettingsFile) writeFileSync(path.join(ROOT, '.env'), example);

  if (hasInstall) await installPackages(answers);
  console.log(messages.step.cleanUp);
  saveState({ ...state, isCleaningUp: true });
  await removeUnused(ROOT, answers);
  // A website that is just shutting down can still write into its folder, so this runs a second time.
  await removeLeftovers(ROOT, answers);
  await runOrThrow(['node', 'scripts/sync-ai-files.mjs']);
  // The user's own text may contain characters that Prettier formats differently.
  if (hasInstall) await runOrThrow(['node', PRETTIER, '--write', '--log-level=warn', 'README.md', 'AGENTS.md']);
  // Deleted last, because up to this point the same command can be run again.
  await rm(KIT_FOLDER, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }).catch(() =>
    console.error(messages.kitLeft),
  );
}

async function installPackages({ hasFrontend }) {
  console.log(messages.step.packages);
  // npm also runs the "prepare" script, which installs the Git hooks.
  await runOrThrow(['npm', 'install', '--no-audit', '--no-fund'], messages.noInternet);
  console.log(messages.step.written);
  await runOrThrow(['node', 'scripts/api-types.mjs']);
  await runOrThrow(['node', 'scripts/helper-list.mjs']);
  if (!hasFrontend) return;
  const { findBrowser, installBrowser } = await import('../../scripts/lib/browser.mjs');
  if (findBrowser()) return;
  console.log(messages.step.browser);
  const isInstalled = await installBrowser().catch(() => false);
  if (!isInstalled) console.error(messages.browserFailed);
}

async function runOrThrow(step, hint = '') {
  if ((await runSteps([step], ROOT)) !== 0) throw new Error(hint);
}

/** Lists changes that setup would mix up or overwrite, meaning everything that isn't from its own interrupted run. */
function findForeignChanges({ hasCommit, changedFiles }, lastRun) {
  const files = hasCommit ? changedFiles : Object.keys(lastRun?.marks ?? {});
  const readyFiles = readFileList(ROOT);
  return files.filter((file) => {
    if ([STATE_FILE, NEW_STATE_FILE, '.env'].includes(file)) return false;
    // Git lists a nested repository with a trailing slash.
    if (!lastRun || file.endsWith('/')) return true;
    if (WRITTEN_AGAIN.test(file)) return false;
    if (existsSync(path.join(ROOT, file))) return !isFromLastRun(file, lastRun);
    return !(file in lastRun.marks) && !isRemovedBySetup(file) && !readyFiles.includes(file);
  });
}

const getMark = (content) => createHash('sha256').update(content).digest('hex');
const readMark = (file) => getMark(readFileSync(path.join(ROOT, file)));
/** The ready project copies .env.example to .env on its first start, so an identical file hasn't been edited yet. */
const isOnlyExample = () =>
  existsSync(path.join(ROOT, '.env.example')) && readMark('.env') === readMark('.env.example');
const isFromLastRun = (file, lastRun) => lastRun?.marks[file]?.includes(readMark(file)) ?? false;

/** Records which contents each file may have if this run is interrupted: the current one or the new one. */
function addMarks(marks, files) {
  const all = { ...marks };
  for (const [file, content] of files) {
    const known = all[file] ?? (existsSync(path.join(ROOT, file)) ? [readMark(file)] : []);
    all[file] = [...new Set([...known, getMark(content)])];
  }
  return all;
}

function readLastRun() {
  const file = path.join(ROOT, STATE_FILE);
  return existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : null;
}

/** Written to a temporary file first, because a half-written state file would block every later run. */
function saveState(state) {
  writeFileSync(path.join(ROOT, NEW_STATE_FILE), JSON.stringify(state));
  renameSync(path.join(ROOT, NEW_STATE_FILE), path.join(ROOT, STATE_FILE));
}

import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { parseArgs } from 'node:util';
import { listFilesWithoutGit, openRepository } from './changes.mjs';
import { checkMessageFile } from './check-commits.mjs';
import { listNotices } from './check-weakened.mjs';
import { EXIT_CODES } from './exit-codes.mjs';
import { listAllChecks, listCommitChecks } from './list-checks.mjs';
import { messages } from './messages.mjs';
import { arePackagesInstalled } from './packages.mjs';
import { shorten } from './program-output.mjs';
import { readProject } from './project.mjs';
import { writeReviewInput } from './review-input.mjs';
import { runSideBySide } from './run-side-by-side.mjs';
import { readSettings } from './settings-file.mjs';
import { checkUnused, prepareTools } from './tool-checks.mjs';

// Setup removes this file. Until then, the checks would trip over the kit's bad examples.
const SETUP_FILE = 'kit/setup.mjs';
const TOOLS_AT_ONCE = 4;
const MAX_LINES = 40;
const MIN_LINES_EACH = 5;
const MAX_NOTICES = 10;

/** Runs check.mjs with the given options and returns the exit code. */
export async function runCheck(args) {
  const { option, value, problem } = readOption(args);
  if (problem) return fail(messages.checkUsage(problem));
  if (option === 'commit-message') return checkMessageFile(value);
  const project = readProject();
  const repository = openRepository(project.root);
  const missing = findWhatIsMissing(option, project.root, repository);
  if (missing) return fail(missing);
  if (option === 'changes') return writeReviewInput(project.root, repository);

  const context = { project, repository, settings: readSettings(project.root) };
  if (option === 'staged') return runAll(listCommitChecks(context), context);
  if (option === 'unused') return runAll([{ name: 'unused', run: () => checkUnused(project.root) }], context);
  return checkEverything(context);
}

function findWhatIsMissing(option, root, repository) {
  if (!repository && ['staged', 'changes'].includes(option)) return messages.needsGit;
  if (option === 'changes') return null;
  if (option !== 'staged' && existsSync(path.join(root, SETUP_FILE))) return messages.setupFirst;
  return arePackagesInstalled(root) ? null : messages.packagesMissing;
}

async function checkEverything(context) {
  const { project, repository } = context;
  const broken = await prepareTools(project);
  if (broken.length > 0) return report([{ name: 'preparation', problems: broken }], context);
  const files = repository ? repository.listFiles() : listFilesWithoutGit(project.root);
  const changes = repository?.readChanges();
  const readText = (file) => readFileSync(path.join(project.root, file), 'utf8');
  const exitCode = await runAll(listAllChecks({ ...context, files, changes, readText }), context);
  // An AI tool can forget a rule in AGENTS.md, but it reads this line at the end of every feature.
  if (exitCode === EXIT_CODES.done) console.log(messages.lastStep);
  showNotices(changes);
  return exitCode;
}

function readOption(args) {
  try {
    const { values } = parseArgs({
      args,
      options: {
        staged: { type: 'boolean' },
        changes: { type: 'boolean' },
        unused: { type: 'boolean' },
        'commit-message': { type: 'string' },
      },
    });
    const [[option, value] = [], ...others] = Object.entries(values);
    return { option, value, problem: others.length > 0 ? messages.onlyOneOption : null };
  } catch (error) {
    return { problem: error.message };
  }
}

function fail(text) {
  console.error(text);
  return EXIT_CODES.cannotStart;
}

async function runAll(checks, context) {
  const jobs = checks.map(({ name, run }) => async () => ({ name, ...toResult(await run()) }));
  return report(await runSideBySide(jobs, TOOLS_AT_ONCE), context);
}

/** A check returns its problems as lines. If it skipped something, it also returns a note. */
const toResult = (result) => (Array.isArray(result) ? { problems: result } : result);

function report(results, { repository, settings }) {
  const failed = results.filter(({ problems }) => problems.length > 0);
  const linesEach = Math.max(MIN_LINES_EACH, Math.floor(MAX_LINES / Math.max(1, failed.length)));
  for (const { name, problems } of failed) {
    console.log(settings.hideValues(`\n✖ ${name}\n${shorten(problems, linesEach)}`));
  }
  const notes = [...results.map(({ note }) => note), repository ? null : messages.withoutGit].filter(Boolean);
  if (notes.length > 0) console.log(notes.join('\n'));
  const names = failed.map(({ name }) => name).join(', ');
  console.log(failed.length > 0 ? `\n${messages.checksFailed(names)}` : messages.checksPassed(results.length));
  return failed.length > 0 ? EXIT_CODES.failed : EXIT_CODES.done;
}

function showNotices(changes) {
  const notices = changes ? listNotices(changes) : [];
  if (notices.length > 0) console.log(`\n${messages.notices.title}\n${shorten(notices, MAX_NOTICES)}`);
}

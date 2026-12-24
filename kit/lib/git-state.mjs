import { spawnSync } from 'node:child_process';
import { setupMessages as messages } from './setup-messages.mjs';

const MOST_OUTPUT = 100_000_000;
const FIRST_MESSAGE = 'chore: start with the untouched kit';
const KIT_ADDRESS =
  /^(?:https:\/\/(?:[^/@]+@)?github\.com\/|(?:ssh:\/\/)?git@github\.com[:/])suthakaranburaj\/write-it-once(?:\.git)?\/?$/i;

/** Runs Git without a shell. */
function git(root, ...options) {
  const { status, stdout, stderr } = spawnSync('git', ['-c', 'core.quotePath=false', ...options], {
    cwd: root,
    encoding: 'utf8',
    maxBuffer: MOST_OUTPUT,
    windowsHide: true,
  });
  return { isDone: status === 0, text: stdout ?? '', problem: stderr ?? '' };
}

/** Says what setup has to know about Git. A folder inside another repository counts as one without Git. */
export function readGitState(root) {
  const place = git(root, 'rev-parse', '--show-cdup');
  const isOwnRepository = place.isDone && place.text.trim() === '';
  const hasCommit = isOwnRepository && git(root, 'rev-parse', '--verify', '--quiet', 'HEAD').isDone;
  const changedFiles = hasCommit ? listChangedFiles(root) : [];
  return {
    isInstalled: git(root, '--version').isDone,
    isOwnRepository,
    hasCommit,
    // Git can't save a commit without them.
    hasAuthor: ['user.name', 'user.email'].every((name) => git(root, 'config', name).text.trim() !== ''),
    changedFiles,
    isUntouchedClone: hasCommit && changedFiles.length === 0 && isCloneOfTheKit(root),
  };
}

/** Whether a push would still go to the kit and not to a repository of the student. */
export const hasAddressOfTheKit = (root) => KIT_ADDRESS.test(git(root, 'config', 'remote.origin.url').text.trim());

/** True only when nothing would be lost: every commit is on GitHub, and there is no other branch and no stash. */
function isCloneOfTheKit(root) {
  const read = (...options) => {
    const { isDone, text } = git(root, ...options);
    return isDone ? text.trim() : null;
  };
  return (
    hasAddressOfTheKit(root) &&
    read('remote') === 'origin' &&
    // Without a branch of its own, this gives nothing.
    read('for-each-ref', '--format=%(refname:short)', 'refs/heads') === read('symbolic-ref', '--short', 'HEAD') &&
    // --all has the stash too.
    read('rev-list', '--max-count=1', '--all', '--not', '--remotes=origin') === ''
  );
}

function listChangedFiles(root) {
  const { text } = git(root, 'status', '--porcelain', '-z', '--untracked-files=all', '--no-renames');
  // Two letters and a space stand before each name.
  return text
    .split('\0')
    .filter(Boolean)
    .map((line) => line.slice(3));
}

function gitOrThrow(root, ...options) {
  const { isDone, text, problem } = git(root, ...options);
  if (!isDone) throw new Error(messages.gitFailed(options[0], problem.trim()));
  return text.trim();
}

/** Starts a repository and saves the untouched kit, so that setup can be undone. */
export function startRepository(root) {
  gitOrThrow(root, 'init', '--quiet', '-b', 'main');
  gitOrThrow(root, 'add', '--all');
  // The Git checks can be on already, and they would find the made-up passwords in the tests of the kit.
  gitOrThrow(root, 'commit', '--quiet', '--no-verify', '-m', FIRST_MESSAGE);
}

/** Gives a clone a history of its own: one commit with the same files, and no address of the kit. */
export function restartHistory(root) {
  // This way no file changes, and the Git checks of the project don't run.
  const commit = gitOrThrow(root, 'commit-tree', 'HEAD^{tree}', '-m', FIRST_MESSAGE);
  gitOrThrow(root, 'reset', '--quiet', '--soft', commit);
  gitOrThrow(root, 'branch', '-M', 'main');
  const tags = gitOrThrow(root, 'tag', '--list').split('\n').filter(Boolean);
  if (tags.length > 0) gitOrThrow(root, 'tag', '--delete', ...tags);
  gitOrThrow(root, 'remote', 'remove', 'origin');
}

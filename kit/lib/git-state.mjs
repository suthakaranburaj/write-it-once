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

/** Collects what setup needs to know about Git. A folder inside another repository counts as having no Git. */
export function readGitState(root) {
  const place = git(root, 'rev-parse', '--show-cdup');
  const isOwnRepository = place.isDone && place.text.trim() === '';
  const hasCommit = isOwnRepository && git(root, 'rev-parse', '--verify', '--quiet', 'HEAD').isDone;
  const changedFiles = hasCommit ? listChangedFiles(root) : [];
  return {
    isInstalled: git(root, '--version').isDone,
    isOwnRepository,
    hasCommit,
    // Git can't create a commit without them.
    hasAuthor: ['user.name', 'user.email'].every((name) => git(root, 'config', name).text.trim() !== ''),
    changedFiles,
    isUntouchedClone: hasCommit && changedFiles.length === 0 && isCloneOfTheKit(root),
  };
}

/** Checks whether a push would still go to the kit instead of the user's own repository. */
export const hasAddressOfTheKit = (root) => KIT_ADDRESS.test(git(root, 'config', 'remote.origin.url').text.trim());

/** True only if nothing would be lost: every commit is on GitHub, and there are no other branches or stashes. */
function isCloneOfTheKit(root) {
  const read = (...options) => {
    const { isDone, text } = git(root, ...options);
    return isDone ? text.trim() : null;
  };
  return (
    hasAddressOfTheKit(root) &&
    read('remote') === 'origin' &&
    // Empty when no branch is checked out.
    read('for-each-ref', '--format=%(refname:short)', 'refs/heads') === read('symbolic-ref', '--short', 'HEAD') &&
    // --all includes the stash.
    read('rev-list', '--max-count=1', '--all', '--not', '--remotes=origin') === ''
  );
}

function listChangedFiles(root) {
  const { text } = git(root, 'status', '--porcelain', '-z', '--untracked-files=all', '--no-renames');
  // Each name is preceded by two status letters and a space.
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

/** Creates a repository and commits the untouched kit, so that setup can be undone. */
export function startRepository(root) {
  gitOrThrow(root, 'init', '--quiet', '-b', 'main');
  gitOrThrow(root, 'add', '--all');
  // The Git hooks may already be active, and they would reject the fake secrets in the kit's tests.
  gitOrThrow(root, 'commit', '--quiet', '--no-verify', '-m', FIRST_MESSAGE);
}

/** Gives a clone its own history: a single commit with the same files, and no remote pointing to the kit. */
export function restartHistory(root) {
  // Leaves the files alone and doesn't trigger the project's Git hooks.
  const commit = gitOrThrow(root, 'commit-tree', 'HEAD^{tree}', '-m', FIRST_MESSAGE);
  gitOrThrow(root, 'reset', '--quiet', '--soft', commit);
  gitOrThrow(root, 'branch', '-M', 'main');
  const tags = gitOrThrow(root, 'tag', '--list').split('\n').filter(Boolean);
  if (tags.length > 0) gitOrThrow(root, 'tag', '--delete', ...tags);
  gitOrThrow(root, 'remote', 'remove', 'origin');
}

import { spawnSync } from 'node:child_process';
import { setupMessages as messages } from './setup-messages.mjs';

const MOST_OUTPUT = 100_000_000;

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
  return {
    isInstalled: git(root, '--version').isDone,
    isOwnRepository,
    hasCommit,
    // Git can't save a commit without them.
    hasAuthor: ['user.name', 'user.email'].every((name) => git(root, 'config', name).text.trim() !== ''),
    changedFiles: hasCommit ? listChangedFiles(root) : [],
  };
}

function listChangedFiles(root) {
  const { text } = git(root, 'status', '--porcelain', '-z', '--untracked-files=all', '--no-renames');
  // Two letters and a space stand before each name.
  return text
    .split('\0')
    .filter(Boolean)
    .map((line) => line.slice(3));
}

/** Starts a repository and saves the untouched kit, so that setup can be undone. */
export function startRepository(root) {
  for (const options of [
    ['init', '--quiet', '-b', 'main'],
    ['add', '--all'],
    ['commit', '--quiet', '-m', 'chore: start with the untouched kit'],
  ]) {
    const { isDone, problem } = git(root, ...options);
    if (!isDone) throw new Error(messages.gitFailed(options[0], problem.trim()));
  }
}

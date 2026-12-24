import { spawnSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, readdirSync, rmSync, statSync } from 'node:fs';
import path from 'node:path';

const MAX_OUTPUT = 500_000_000;
// In the order in which Git lists them.
const MAIN_BRANCHES = ['HEAD', 'main', 'master'].map((name) => `refs/remotes/origin/${name}`);
// Setup removes these. Without this, the first check would list them all, and name every new file as a moved one.
const KIT_PLACES = ['kit', '.github/workflows/kit.yml'];
const NOT_FOR_REVIEW = ['package-lock.json', 'docs/helpers.md', 'client/src/types/api.ts'];
// What Git ignores. Only for a project without Git.
const IGNORED = /(^|\/)(node_modules|\.next|\.run|\.git|generated|data|test-results|playwright-report)(\/|$)/;

/** Gives what the checks need from Git, or null when the project is not the root of its own repository. */
export function openRepository(root) {
  const git = (args, { input, env } = {}) => {
    const { status, stdout } = spawnSync('git', ['-c', 'core.quotePath=false', ...args], {
      cwd: root,
      encoding: 'utf8',
      maxBuffer: MAX_OUTPUT,
      windowsHide: true,
      input,
      env: { ...process.env, ...env },
    });
    return status === 0 ? stdout : null;
  };
  if (git(['rev-parse', '--show-cdup'])?.trim() !== '') return null;
  const listWith = (...args) => splitNames(git(args));
  // A file can be in the commit and already gone from the folder. A repository inside of this one is a folder.
  const isFile = (file) => statSync(path.join(root, file), { throwIfNoEntry: false })?.isFile() ?? false;

  return {
    /** Every file that Git doesn't ignore, also a new one that isn't added yet. */
    listFiles: () =>
      [...new Set(listWith('ls-files', '-z', '--cached', '--others', '--exclude-standard'))].filter(isFile),
    listTracked: () => listWith('ls-files', '-z', '--cached'),
    listStaged: () =>
      listWith('diff', '--cached', '--name-only', '-z', '--diff-filter=ACMR', '--ignore-submodules=all'),
    isFile,
    /** Writes the files as they are in the commit. They can differ from the files in the folder. */
    exportStaged(files, folder) {
      rmSync(path.join(root, folder), { recursive: true, force: true });
      git(['checkout-index', '-z', '--stdin', `--prefix=${folder}/`], { input: files.join('\0') });
    },
    listNewCommits: () => splitLines(git(['log', '--format=%h %s', `${findBase(git)}..HEAD`])),
    getLastCommit: () => git(['rev-parse', '--short', 'HEAD'])?.trim() ?? null,
    readChanges: () => readChanges(root, git),
  };
}

const splitNames = (text) => text?.split('\0').filter(Boolean) ?? [];
const splitLines = (text) => text?.split('\n').filter(Boolean) ?? [];

/** Where the work began: at the main branch on GitHub, or at the last commit when there is none. */
function findBase(git) {
  const [main] = splitLines(git(['for-each-ref', '--format=%(refname)', ...MAIN_BRANCHES]));
  const start = main ? git(['merge-base', 'HEAD', main]) : git(['rev-parse', '--verify', '--quiet', 'HEAD']);
  // Before the first commit, everything is new. This gives the number of an empty folder.
  return (start ?? git(['hash-object', '-t', 'tree', '--stdin'], { input: '' })).trim();
}

/**
 * Compares the project with its base: commits, changes that are not committed, and files that are not added yet. It
 * works on a copy of Git's index, so what the student has staged stays as it is.
 */
function readChanges(root, git) {
  const base = findBase(git);
  const own = path.resolve(root, git(['rev-parse', '--git-path', 'index']).trim());
  const copy = path.join(root, '.run/git-index');
  mkdirSync(path.dirname(copy), { recursive: true });
  rmSync(copy, { force: true });
  if (existsSync(own)) copyFileSync(own, copy);
  const withCopy = (args) => git(args, { env: { GIT_INDEX_FILE: copy } });
  withCopy(['add', '--all']);
  const compare = ['diff', '--cached', '--find-renames', '--no-ext-diff', '--no-color'];
  const leaveOut = (files) => ['--', '.', ...files.map((file) => `:(exclude)${file}`)];
  const removed = KIT_PLACES.filter((place) => !existsSync(path.join(root, place)));
  return {
    // Setup has just run, and nothing is committed since then: what it changed is not the work of the student.
    isAfterSetup: removed.includes('kit') && git(['cat-file', '-e', 'HEAD:kit/setup.mjs']) !== null,
    files: readStatus(withCopy([...compare, '--name-status', '-z', base, ...leaveOut(removed)])),
    readText: () => withCopy([...compare, base, ...leaveOut([...removed, ...NOT_FOR_REVIEW])]),
    readOld: (file) => git(['show', `${base}:${file}`]) ?? '',
    root,
  };
}

/** Git writes "M file", and "R100 old new" for a file with a new name, with a zero sign after each. */
function readStatus(text) {
  const parts = splitNames(text);
  const files = [];
  while (parts.length > 0) {
    const [letter] = parts.shift();
    const oldFile = parts.shift();
    const file = letter === 'R' ? parts.shift() : oldFile;
    files.push({ status: { A: 'new', D: 'deleted', R: 'renamed' }[letter] ?? 'changed', file, oldFile });
  }
  return files.filter(({ file }) => !NOT_FOR_REVIEW.includes(file));
}

/** Lists the files of a project without Git. */
export function listFilesWithoutGit(root) {
  return readdirSync(root, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => path.relative(root, path.join(entry.parentPath, entry.name)).replaceAll(path.sep, '/'))
    .filter((file) => !IGNORED.test(file) && !isSecretFile(file));
}

/** .env and its relatives hold passwords. Only .env.example is for everybody. */
export function isSecretFile(file) {
  const name = path.posix.basename(file);
  return /^\.env(\..+)?$/.test(name) && name !== '.env.example';
}

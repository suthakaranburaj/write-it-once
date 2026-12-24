import { rmSync } from 'node:fs';
import path from 'node:path';
import { isSecretFile } from './changes.mjs';
import { findBadMessages } from './check-commits.mjs';
import { findWrongNames } from './check-names.mjs';
import { findPublicSecrets, findWrongSettings } from './check-settings.mjs';
import { findWeakenedTests } from './check-weakened.mjs';
import { messages } from './messages.mjs';
import { checkTests } from './test-checks.mjs';
import { checkCopies, checkFormat, checkLint, checkSecrets, checkTypes, checkUpToDate } from './tool-checks.mjs';

const SETTINGS_CODE = /^(?:server|client|scripts|e2e)\/.*\.(?:[cm]?[jt]s|[jt]sx)$|^\w+\.config\.\w+$/;
const STAGED_FOLDER = '.run/staged';

/** All checks of the project. The slow ones come first, so that they don't have to wait for a free slot. */
export function listAllChecks({ project, repository, settings, files, changes, readText }) {
  const { root, hasFrontend, hasTests } = project;
  const sides = hasFrontend ? ['server', 'client'] : ['server'];
  const readSources = () =>
    files.filter((file) => SETTINGS_CODE.test(file)).map((file) => ({ file, text: readText(file) }));
  return [
    { name: 'lint', run: () => checkLint(root) },
    ...(hasTests
      ? sides.map((side) => ({ name: `tests (${side})`, run: () => checkTests(project, side, settings) }))
      : []),
    ...sides.map((side) => ({ name: `types (${side})`, run: () => checkTypes(root, side) })),
    ...(hasFrontend ? [{ name: 'types (e2e)', run: () => checkTypes(root, '.') }] : []),
    { name: 'format', run: () => checkFormat(root) },
    { name: 'secrets', run: () => checkAllSecrets({ root, repository, files }) },
    { name: 'list of helpers', run: () => checkUpToDate(root, 'helper-list') },
    { name: hasFrontend ? 'types of the API' : 'API docs', run: () => checkUpToDate(root, 'api-types') },
    { name: 'files for the AI tools', run: () => checkUpToDate(root, 'sync-ai-files') },
    ...sides.map((side) => ({ name: `copies (${side})`, run: () => checkCopies(root, `${side}/src`) })),
    { name: 'names', run: () => findWrongNames(files) },
    { name: 'settings', run: () => findWrongSettings({ sources: readSources(), example: readText('.env.example') }) },
    { name: 'public settings', run: () => findPublicSecrets(readText('.env.example')) },
    ...(repository
      ? [
          { name: 'commits', run: () => findBadMessages(repository.listNewCommits()) },
          { name: 'weakened tests', run: () => findWeakenedTests(changes) },
        ]
      : []),
  ];
}

/**
 * The pre-commit checks, limited to the staged files. The code rules take several seconds, so they only run in the full
 * check.
 */
export function listCommitChecks({ project: { root }, repository }) {
  const files = repository.listStaged();
  const inFolder = files.filter(repository.isFile);
  return [
    { name: 'secrets', run: () => checkStagedSecrets({ root, repository, files }) },
    { name: 'format', run: () => checkFormat(root, inFolder) },
  ];
}

async function checkAllSecrets({ root, repository, files }) {
  const tracked = repository?.listTracked().filter(isSecretFile) ?? [];
  return [...tracked.map(messages.secretFile), ...(await checkSecrets(root, files))];
}

async function checkStagedSecrets({ root, repository, files }) {
  repository.exportStaged(files, STAGED_FOLDER);
  try {
    const problems = await checkSecrets(root, files, STAGED_FOLDER);
    return [...files.filter(isSecretFile).map(messages.secretFile), ...problems];
  } finally {
    rmSync(path.join(root, STAGED_FOLDER), { recursive: true, force: true });
  }
}

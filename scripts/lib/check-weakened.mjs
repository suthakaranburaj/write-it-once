import { readFileSync } from 'node:fs';
import path from 'node:path';
import { messages } from './messages.mjs';

const TEST_FILE = /\.(?:test|spec)\.[jt]sx?$/;
const SOURCE_FILE = /^(?:server|client|scripts|e2e)\/.*\.(?:[cm]?[jt]s|[jt]sx|prisma)$/;
// Matches it.skip(...), describe.only(...), test.skip.each(...) and it('...', { skip: true }, ...), but not
// it.skipIf(...).
const SWITCHED_OFF = /\b(?:it|test|describe|suite)(?:\.\w+)*\.(?:skip|only)\b|\b(?:skip|only):\s*true\b/g;
const CHECK_SETTINGS =
  /(?:^|\/)(?:eslint|vitest|playwright)\.config\.\w+$|(?:^|\/)tsconfig[\w.]*\.json$|^(?:\.prettier(?:rc\.json|ignore)|\.secretlintrc\.json|knip\.json|kit\.config\.json)$|^(?:scripts|\.githooks|\.github\/workflows)\//;

export const isTestFile = (file) => TEST_FILE.test(file);

/** Finds test files that have more .skip or .only than before. */
export function findWeakenedTests({ files, readOld, root }) {
  return files
    .filter(({ status, file }) => status !== 'deleted' && isTestFile(file))
    .filter(({ status, file, oldFile }) => {
      const before = status === 'new' ? 0 : countSwitchedOff(readOld(oldFile));
      return countSwitchedOff(readFileSync(path.join(root, file), 'utf8')) > before;
    })
    .map(({ file }) => messages.weakened(file));
}

const countSwitchedOff = (text) => text.match(SWITCHED_OFF)?.length ?? 0;

/** Lists changes that may be fine but deserve a look. They never fail the check. */
export function listNotices({ files, isAfterSetup }) {
  if (isAfterSetup) return [];
  const kinds = [
    [messages.notices.deletedTest, ({ status, file }) => status === 'deleted' && isTestFile(file)],
    [messages.notices.changedTest, ({ status, file }) => ['changed', 'renamed'].includes(status) && isTestFile(file)],
    [messages.notices.deletedSettings, ({ status, file }) => status === 'deleted' && CHECK_SETTINGS.test(file)],
    [messages.notices.deletedSource, ({ status, file }) => status === 'deleted' && SOURCE_FILE.test(file)],
    // New files are left out, because the checks only use the config files they know.
    [messages.notices.checkSettings, ({ status, file }) => status !== 'new' && CHECK_SETTINGS.test(file)],
  ];
  const seen = new Set();
  return kinds.flatMap(([describe, fits]) =>
    files
      .filter((change) => !seen.has(change.file) && fits(change))
      .map(({ file }) => {
        seen.add(file);
        return describe(file);
      }),
  );
}

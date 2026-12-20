import { readFileSync } from 'node:fs';
import { EXIT_CODES } from './exit-codes.mjs';
import { messages } from './messages.mjs';

const GOOD = /^(?:feat|fix|docs|style|refactor|perf|test|build|ci|chore|revert)(?:\([\w ./-]+\))?!?: \S/;
// Git and GitHub write these themselves.
const BY_GIT = /^(?:Merge |Revert "|Reapply "|fixup! |squash! |amend! |Initial commit$)/;

const isGood = (line) => GOOD.test(line) || BY_GIT.test(line);

/** Finds commits with a message that doesn't fit. Each one is "number message". */
export function findBadMessages(commits) {
  const bad = commits.filter((commit) => !isGood(commit.replace(/^\S+ /, '')));
  return bad.length > 0 ? [...bad, messages.goodMessage, messages.changeMessage] : [];
}

/** Checks the message that Git is about to save. Git gives it as a file, with comments in lines with #. */
export function checkMessageFile(file) {
  const line = readFileSync(file, 'utf8')
    .split(/\r?\n/)
    .find((one) => one.trim() !== '' && !one.startsWith('#'));
  // Git itself stops an empty message.
  if (line === undefined || isGood(line)) return EXIT_CODES.done;
  console.error(`${messages.badMessage(line)}\n${messages.goodMessage}`);
  return EXIT_CODES.failed;
}

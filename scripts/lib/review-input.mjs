import { writeFileSync } from 'node:fs';
import path from 'node:path';
import { isTestFile } from './check-weakened.mjs';
import { EXIT_CODES } from './exit-codes.mjs';
import { messages } from './messages.mjs';

const FILE = 'docs/review-input.md';
const FENCE = '`';

/** Writes what a reviewer needs to know into docs/review-input.md, because the review agents can't run Git. */
export function writeReviewInput(root, repository) {
  const changes = repository.readChanges();
  const { title, asked, files, changed, nothing } = messages.review;
  const text = [
    title(new Date().toLocaleString('sv'), repository.getLastCommit() ?? '-'),
    `## ${asked}\n\n`,
    `## ${files}\n\n${sortForReview(changes.files).map(describeFile).join('\n') || nothing}`,
    `## ${changed}\n\n${fence(changes.readText())}`,
  ];
  writeFileSync(path.join(root, FILE), `${text.join('\n\n')}\n`);
  console.log(messages.review.written(FILE));
  return EXIT_CODES.done;
}

/** Deleted tests come first, then changed ones, because a weaker test can hide a mistake. */
function sortForReview(files) {
  const getPlace = ({ status, file }) => {
    if (!isTestFile(file)) return 2;
    return status === 'deleted' ? 0 : 1;
  };
  return [...files].sort((one, other) => getPlace(one) - getPlace(other));
}

const describeFile = ({ status, file, oldFile }) =>
  `- ${status}: ${file}${status === 'renamed' ? ` (${messages.review.before(oldFile)})` : ''}`;

/** The changes can hold a Markdown block themselves, so the marks around them have to be longer. */
function fence(text) {
  const longest = Math.max(0, ...(text.match(/`+/g) ?? []).map((marks) => marks.length));
  const marks = FENCE.repeat(Math.max(3, longest + 1));
  return `${marks}diff\n${text.trimEnd()}\n${marks}`;
}

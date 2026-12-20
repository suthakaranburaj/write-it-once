import { parseArgs } from 'node:util';
import { PROJECT_NAME } from './assemble.mjs';
import { setupMessages as messages } from './setup-messages.mjs';

const MOST_LETTERS = { about: 300, due: 100, 'licence-names': 200 };
const YES_NO = ['yes', 'no'];
const CHOICES = {
  database: ['postgresql', 'mongodb', 'sqlite'],
  ...{ frontend: YES_NO, tests: YES_NO, ml: YES_NO, licence: YES_NO },
  git: ['start', 'none'],
  tool: ['claude-code', 'grok-build', 'opencode', 'antigravity'],
};
// The others are needed. Setup itself says when it needs --git.
const MAY_BE_MISSING = ['git', 'tool', 'licence-names'];
const NAMES = ['name', ...Object.keys(MOST_LETTERS), ...Object.keys(CHOICES)];

/** Reads the options of setup. `problems` names everything that is wrong, and not only the first thing. */
export function readAnswers(args) {
  const options = Object.fromEntries(NAMES.map((name) => [name, { type: 'string' }]));
  const { values, positionals } = parseArgs({
    args,
    options: { ...options, 'no-install': { type: 'boolean' } },
    strict: false,
    allowPositionals: true,
  });
  const given = Object.fromEntries(
    Object.entries(values).map(([name, value]) => [name, typeof value === 'string' ? toOneLine(value) : value]),
  );
  const problems = [
    ...NAMES.flatMap((name) => findProblem(name, given)),
    ...Object.keys(given)
      .filter((name) => !NAMES.includes(name) && name !== 'no-install')
      .map(messages.unknownOption),
    ...positionals.map(messages.wordWithoutOption),
  ];
  return {
    problems,
    git: given.git,
    tool: given.tool,
    hasInstall: !given['no-install'],
    answers: {
      name: given.name,
      backend: 'express',
      database: given.database,
      hasFrontend: given.frontend === 'yes',
      hasTests: given.tests === 'yes',
      hasMlRules: given.ml === 'yes',
      licenceNames: given.licence === 'yes' ? splitNames(given['licence-names']) : [],
      about: shorten(given.about, MOST_LETTERS.about),
      dueDate: shorten(given.due, MOST_LETTERS.due),
    },
  };
}

function findProblem(name, given) {
  const value = given[name];
  if (name === 'licence-names' && given.licence === 'yes' && splitNames(value).length === 0) {
    return [messages.namesMissing];
  }
  if (value === undefined) return MAY_BE_MISSING.includes(name) ? [] : [messages.missing(name, CHOICES[name])];
  // An option without a value is `true` here.
  if (value === true || value === '') return [messages.missing(name, CHOICES[name])];
  if (name === 'name' && !PROJECT_NAME.test(value)) return [messages.wrongName];
  if (CHOICES[name] && !CHOICES[name].includes(value)) return [messages.wrongChoice(name, value, CHOICES[name])];
  return [];
}

const splitNames = (text) =>
  typeof text === 'string'
    ? shorten(text, MOST_LETTERS['licence-names'])
        .split(',')
        .map((name) => name.trim())
        .filter(Boolean)
    : [];

/** A line break would end the sentence that the text stands in. */
const toOneLine = (text) => text.replace(/[\s\p{Cc}]+/gu, ' ').trim();

/** Counts whole signs, so that no emoji is cut into two. */
const shorten = (text, most) => (typeof text === 'string' ? [...text].slice(0, most).join('') : text);

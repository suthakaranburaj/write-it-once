import path from 'node:path';
import { messages } from './messages.mjs';
import { runNode, runTool } from './run-tool.mjs';

// Windows limits a command line to about 32,000 characters.
const FILES_PER_RUN = 200;
const NOT_FOR_COPIES = ['**/*.test.*', '**/messages/**', '**/generated/**', '**/types/api.ts'];

const toLines = (text) => text.split(/\r?\n/).filter((line) => line.trim() !== '');

/**
 * Returns the problems a tool printed. If it failed without naming any, the tool itself broke, which must never look
 * like "no problems".
 */
export function listProblems(tool, result, findProblems = ({ output }) => toLines(output)) {
  if (result.exitCode === 0) return [];
  const problems = findProblems(result);
  return problems.length > 0 ? problems : [messages.toolBroke(tool, result.exitCode), ...toLines(result.stderr)];
}

/**
 * Generates what the other checks depend on, because after a pull the database client and page types can be outdated.
 */
export async function prepareTools({ root, database, hasFrontend }) {
  const tools = [
    ...(database === 'mongodb' ? [] : [['prisma', 'generate', 'server']]),
    ...(hasFrontend ? [['next', 'typegen', 'client']] : []),
  ];
  const results = await Promise.all(
    tools.map(async ([tool, command, side]) =>
      listProblems(tool, await runTool(tool, [command], { cwd: path.join(root, side) })),
    ),
  );
  return results.flat();
}

/** Prettier: finds unformatted files. */
export function checkFormat(root, files = ['.']) {
  return runInParts('prettier', ['--list-different', '--ignore-unknown'], { root, files }, ({ output }) => {
    const lines = toLines(output);
    return lines.length > 0 ? [messages.notFormatted, ...lines] : [];
  });
}

/** ESLint: finds rule violations. Unchanged files are cached between runs. */
export function checkLint(root) {
  const memory = ['--cache', '--cache-strategy', 'content', '--cache-location', '.run/eslint-cache'];
  const options = ['--format', 'json', '--max-warnings', '0', '--no-warn-ignored', ...memory];
  return runInParts('eslint', options, { root, files: ['.'] }, ({ stdout }) =>
    readFindings(stdout, root).map(({ place, line, column, message, ruleId }) => {
      const rule = ruleId ? ` (${ruleId})` : '';
      return `${place}:${line ?? 1}:${column ?? 1} ${message.replace(/\s+/g, ' ')}${rule}`;
    }),
  );
}

/** TypeScript: finds type errors on one side. */
export async function checkTypes(root, side) {
  const result = await runTool('typescript', ['-p', side, '--noEmit', '--pretty', 'false'], { cwd: root });
  return listProblems('typescript', result);
}

/** jscpd: finds duplicated code. */
export async function checkCopies(root, folder) {
  const limits = ['--min-tokens', '40', '--min-lines', '5', '--ignore', NOT_FOR_COPIES.join(',')];
  const options = [folder, ...limits, '--reporters', 'ai', '--exit-code', '1'];
  const result = await runTool('jscpd', options, { cwd: root });
  return listProblems('jscpd', result, ({ output }) => {
    const copies = toLines(output).filter((line) => line.includes(' ~ '));
    return copies.length > 0 ? [messages.copied(folder), ...copies] : toLines(output);
  });
}

/** secretlint: finds passwords and keys, and never prints them. `folder` is where a copy of the files is. */
export function checkSecrets(root, files, folder = '.') {
  const inFolder = files.map((file) => path.posix.join(folder, file));
  const options = ['--no-glob', '--no-gitignore', '--format', 'json'];
  return runInParts('secretlint', options, { root, files: inFolder }, ({ stdout }) => {
    const found = readFindings(stdout, path.join(root, folder));
    // The part after the colon is the masked secret.
    const lines = found.map(({ place, loc, message }) => `${place}:${loc.start.line} ${message.split(':')[0]}`);
    return lines.length > 0 ? [messages.secretFound, ...lines] : [];
  });
}

/** Runs one of our own scripts with --check, which reports whether its generated file is up to date. */
export async function checkUpToDate(root, script) {
  return listProblems(script, await runNode([`scripts/${script}.mjs`, '--check'], { cwd: root }));
}

/** knip: finds unused files, packages and exports. */
export async function checkUnused(root) {
  return listProblems('knip', await runTool('knip', ['--no-progress', '--no-config-hints'], { cwd: root }));
}

/** Runs a tool in batches of files and returns all problems. */
async function runInParts(tool, options, { root, files }, findProblems) {
  const problems = [];
  for (let start = 0; start < files.length; start += FILES_PER_RUN) {
    const part = [...options, ...files.slice(start, start + FILES_PER_RUN)];
    problems.push(...listProblems(tool, await runTool(tool, part, { cwd: root }), findProblems));
  }
  // Two batches can start with the same line.
  return [...new Set(problems)];
}

/** Reads the JSON that ESLint and secretlint print. `place` is the file, relative to `root`. */
function readFindings(stdout, root) {
  return readJson(stdout).flatMap(({ filePath, messages: found }) =>
    found.map((finding) => ({ ...finding, place: path.relative(root, filePath).replaceAll(path.sep, '/') })),
  );
}

function readJson(text) {
  try {
    return JSON.parse(text);
  } catch {
    return [];
  }
}

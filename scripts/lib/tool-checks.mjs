import path from 'node:path';
import { messages } from './messages.mjs';
import { runNode, runTool } from './run-tool.mjs';

// Windows allows only about 32,000 letters in one command.
const FILES_PER_RUN = 200;
const CODE = /\.(?:[cm]?[jt]s|[jt]sx)$/;
const NOT_FOR_COPIES = ['**/*.test.*', '**/tests/**', '**/messages/**', '**/generated/**', '**/types/api.ts'];

const toLines = (text) => text.split(/\r?\n/).filter((line) => line.trim() !== '');

/**
 * Gives the problems that a tool printed. When it ended with an error and names none, the tool itself broke, and that
 * never looks like "no problem".
 */
export function listProblems(tool, result, findProblems = ({ output }) => toLines(output)) {
  if (result.exitCode === 0) return [];
  const problems = findProblems(result);
  return problems.length > 0 ? problems : [messages.toolBroke(tool, result.exitCode), ...toLines(result.stderr)];
}

/** Runs what the other checks need: after a pull, the code of the database and the pages can be older than the rest. */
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

/** Prettier: finds files that are not formatted. */
export function checkFormat(root, files = ['.']) {
  return runInParts('prettier', ['--list-different', '--ignore-unknown'], { root, files }, ({ output }) => {
    const lines = toLines(output);
    return lines.length > 0 ? [messages.notFormatted, ...lines] : [];
  });
}

/** ESLint: finds code that breaks a rule. All files together use a memory of the last time, because that is quicker. */
export function checkLint(root, files) {
  const memory = ['--cache', '--cache-strategy', 'content', '--cache-location', '.run/eslint-cache'];
  const options = ['--format', 'json', '--max-warnings', '0', '--no-warn-ignored', ...(files ? [] : memory)];
  const own = files?.filter((file) => CODE.test(file)) ?? ['.'];
  return runInParts('eslint', options, { root, files: own }, ({ stdout }) =>
    readFindings(stdout, root).map(({ place, line, column, message, ruleId }) => {
      const rule = ruleId ? ` (${ruleId})` : '';
      return `${place}:${line ?? 1}:${column ?? 1} ${message.replace(/\s+/g, ' ')}${rule}`;
    }),
  );
}

/** TypeScript: finds wrong types of one side. */
export async function checkTypes(root, side) {
  const result = await runTool('typescript', ['-p', side, '--noEmit', '--pretty', 'false'], { cwd: root });
  return listProblems('typescript', result);
}

/** jscpd: finds logic that was copied. */
export async function checkCopies(root, folder) {
  const limits = ['--min-tokens', '40', '--min-lines', '5', '--ignore', NOT_FOR_COPIES.join(',')];
  const options = [folder, ...limits, '--reporters', 'ai', '--exit-code', '1'];
  const result = await runTool('jscpd', options, { cwd: root });
  return listProblems('jscpd', result, ({ output }) => {
    const copies = toLines(output).filter((line) => line.includes(' ~ '));
    return copies.length > 0 ? [messages.copied(folder), ...copies] : toLines(output);
  });
}

/** secretlint: finds passwords and keys, and never shows them. `folder` is where a copy of the files is. */
export function checkSecrets(root, files, folder = '.') {
  const inFolder = files.map((file) => path.posix.join(folder, file));
  const options = ['--no-glob', '--no-gitignore', '--format', 'json'];
  return runInParts('secretlint', options, { root, files: inFolder }, ({ stdout }) => {
    const found = readFindings(stdout, path.join(root, folder));
    // After the colon comes the secret, as stars.
    const lines = found.map(({ place, loc, message }) => `${place}:${loc.start.line} ${message.split(':')[0]}`);
    return lines.length > 0 ? [messages.secretFound, ...lines] : [];
  });
}

/** Runs one of our own scripts with --check, which says whether a file that it writes is still right. */
export async function checkUpToDate(root, script) {
  return listProblems(script, await runNode([`scripts/${script}.mjs`, '--check'], { cwd: root }));
}

/** knip: finds files, packages and exports that nothing uses. */
export async function checkUnused(root) {
  return listProblems('knip', await runTool('knip', ['--no-progress', '--no-config-hints'], { cwd: root }));
}

/** Runs a tool for some files, and gives the problems of all parts. */
async function runInParts(tool, options, { root, files }, findProblems) {
  const problems = [];
  for (let start = 0; start < files.length; start += FILES_PER_RUN) {
    const part = [...options, ...files.slice(start, start + FILES_PER_RUN)];
    problems.push(...listProblems(tool, await runTool(tool, part, { cwd: root }), findProblems));
  }
  // Two parts can have the same first line.
  return [...new Set(problems)];
}

/** Reads what ESLint and secretlint write as JSON: the messages of each file. `place` is the file, seen from `root`. */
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

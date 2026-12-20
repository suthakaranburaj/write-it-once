import path from 'node:path';
import { messages } from './messages.mjs';
import { runNode, runTool } from './run-tool.mjs';

// Windows allows only about 32,000 letters in one command.
const FILES_PER_RUN = 200;
const CODE = /\.(?:[cm]?[jt]s|[jt]sx)$/;
const NOT_FOR_COPIES = ['**/*.test.*', '**/tests/**', '**/messages/**', '**/generated/**', '**/types/api.ts'];

const toLines = (text) => text.split(/\r?\n/).filter((line) => line.trim() !== '');

/** Runs what the other checks need: after a pull, the code of the database and the pages can be older than the rest. */
export async function prepareTools({ root, database, hasFrontend }) {
  const results = await Promise.all([
    ...(database === 'mongodb' ? [] : [runTool('prisma', ['generate'], { cwd: path.join(root, 'server') })]),
    ...(hasFrontend ? [runTool('next', ['typegen'], { cwd: path.join(root, 'client') })] : []),
  ]);
  return results.filter(({ exitCode }) => exitCode !== 0).flatMap(({ output }) => toLines(output));
}

/** Prettier: finds files that are not formatted. */
export async function checkFormat(root, files) {
  const { exitCode, output } = await runInParts('prettier', ['--list-different', '--ignore-unknown'], root, files);
  return exitCode === 0 ? [] : [messages.notFormatted, ...toLines(output)];
}

/** ESLint: finds code that breaks a rule. All files together use a memory of the last time, because that is quicker. */
export async function checkLint(root, files) {
  const memory = ['--cache', '--cache-strategy', 'content', '--cache-location', '.run/eslint-cache'];
  const options = ['--format', 'json', '--max-warnings', '0', '--no-warn-ignored', ...(files ? [] : memory)];
  const { exitCode, output, parts } = await runInParts(
    'eslint',
    options,
    root,
    files?.filter((file) => CODE.test(file)),
  );
  if (exitCode === 0) return [];
  const results = parts.flatMap(({ stdout }) => readJson(stdout));
  if (results.length === 0) return toLines(output);
  return results.flatMap(({ filePath, messages: found }) =>
    found.map(({ line, column, message, ruleId }) => {
      const place = `${toRelative(root, filePath)}:${line ?? 1}:${column ?? 1}`;
      return `${place} ${message.replace(/\s+/g, ' ')}${ruleId ? ` (${ruleId})` : ''}`;
    }),
  );
}

/** TypeScript: finds wrong types of one side. */
export async function checkTypes(root, side) {
  const { exitCode, output } = await runTool('typescript', ['-p', side, '--noEmit', '--pretty', 'false'], {
    cwd: root,
  });
  return exitCode === 0 ? [] : toLines(output);
}

/** jscpd: finds logic that was copied. */
export async function checkCopies(root, folder) {
  const limits = ['--min-tokens', '40', '--min-lines', '5', '--ignore', NOT_FOR_COPIES.join(',')];
  const options = [folder, ...limits, '--reporters', 'ai', '--exit-code', '1'];
  const { exitCode, output } = await runTool('jscpd', options, { cwd: root });
  if (exitCode === 0) return [];
  const copies = toLines(output).filter((line) => line.includes(' ~ '));
  return copies.length > 0 ? [messages.copied(folder), ...copies] : toLines(output);
}

/** secretlint: finds passwords and keys, and never shows them. `folder` is where a copy of the files is. */
export async function checkSecrets(root, files, folder = '.') {
  const inFolder = files.map((file) => path.posix.join(folder, file));
  const options = ['--no-glob', '--no-gitignore', '--format', 'json'];
  const { exitCode, output, parts } = await runInParts('secretlint', options, root, inFolder);
  if (exitCode === 0) return [];
  const found = parts
    .flatMap(({ stdout }) => readJson(stdout))
    .flatMap(({ filePath, messages: secrets }) =>
      secrets.map(({ loc, message }) => {
        const place = `${toRelative(path.join(root, folder), filePath)}:${loc.start.line}`;
        // After the colon comes the secret, as stars.
        return `${place} ${message.split(':')[0]}`;
      }),
    );
  return found.length > 0 ? [messages.secretFound, ...found] : toLines(output);
}

/** Runs one of our own scripts with --check, which says whether a file that it writes is still right. */
export async function checkUpToDate(root, script) {
  const { exitCode, output } = await runNode([`scripts/${script}.mjs`, '--check'], { cwd: root });
  return exitCode === 0 ? [] : toLines(output);
}

/** knip: finds files, packages and exports that nothing uses. */
export async function checkUnused(root) {
  const { exitCode, output } = await runTool('knip', ['--no-progress', '--no-config-hints'], { cwd: root });
  return exitCode === 0 ? [] : toLines(output);
}

/** Runs a tool for some files, or for the whole project without a list of files. */
async function runInParts(tool, options, cwd, files = ['.']) {
  const parts = [];
  for (let start = 0; start < files.length; start += FILES_PER_RUN) {
    parts.push(await runTool(tool, [...options, ...files.slice(start, start + FILES_PER_RUN)], { cwd }));
  }
  const exitCode = Math.max(0, ...parts.map((part) => part.exitCode));
  return { exitCode, output: parts.map((part) => part.output).join('\n'), parts };
}

function readJson(text) {
  try {
    return JSON.parse(text);
  } catch {
    return [];
  }
}

const toRelative = (root, file) => path.relative(root, file).replaceAll(path.sep, '/');

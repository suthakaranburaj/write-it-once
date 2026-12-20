import { createWriteStream, mkdirSync } from 'node:fs';
import path from 'node:path';
import { createInterface } from 'node:readline';
import { stripVTControlCharacters } from 'node:util';
import { messages } from './messages.mjs';

const MAX_LINES = 40;
const QUIET_MS = 200;
const SHORT_GROUP = 3;
const PROBLEM_LEVELS = new Set(['warn', 'error', 'fatal']);

/**
 * Shows lines on the screen in groups. It cuts a long group and shows it only once when it comes again, because an AI
 * tool pays for every line.
 */
export function createScreen() {
  let lines = [];
  let lastLongGroup = '';
  let timer;
  const flush = () => {
    clearTimeout(timer);
    if (lines.length === 0) return;
    const group = lines.join('\n');
    console.error(group === lastLongGroup ? messages.sameAgain : shorten(lines));
    if (lines.length > SHORT_GROUP) lastLongGroup = group;
    lines = [];
  };
  return {
    add(text) {
      lines.push(...text.split('\n'));
      clearTimeout(timer);
      timer = setTimeout(flush, QUIET_MS);
    },
    flush,
  };
}

/** Cuts a long list of lines, and says how many more there are. */
export function shorten(lines, limit = MAX_LINES) {
  const more = lines.length - limit;
  return (more > 0 ? [...lines.slice(0, limit), messages.moreLines(more)] : lines).join('\n');
}

/** Writes everything that a program says into a file in .run/, and gives its problems to the screen. */
export function createLog({ root, name, screen, hideValues }) {
  mkdirSync(path.join(root, '.run'), { recursive: true });
  const file = createWriteStream(path.join(root, '.run', `${name}.log`));
  const follow = (stream, findProblem) => {
    createInterface({ input: stream }).on('line', (raw) => {
      const line = hideValues(stripVTControlCharacters(raw));
      file.write(`${line}\n`);
      const problem = findProblem(line);
      if (problem) screen.add(problem);
    });
  };
  return {
    follow(program) {
      follow(program.stdout, readLogLine);
      follow(program.stderr, (line) => line.trimEnd());
    },
  };
}

/** The server writes its log as JSON. Gives the text of a warning or an error, and nothing for other lines. */
function readLogLine(line) {
  if (!line.startsWith('{')) return '';
  try {
    const { level, msg, err } = JSON.parse(line);
    if (!PROBLEM_LEVELS.has(level)) return '';
    return [`${level}: ${msg}`, err?.stack ?? err?.message].filter(Boolean).join('\n');
  } catch {
    return '';
  }
}

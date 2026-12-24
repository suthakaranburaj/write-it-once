import { copyFileSync, existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { parseEnv } from 'node:util';

// --test-db fills this one in.
const NOT_NEEDED_TO_START = 'TEST_DATABASE_URL';
const SHORTEST_SECRET = 6;
// Matches postgresql://user:password@server. The password itself may contain an @.
const PASSWORD = /^[\w+.-]+:\/\/[^:/@]*:(.+)@/;

/** Returns every setting of an .env file, with the comment directly above it. */
export function readSettingsFile(text) {
  const values = parseEnv(text);
  const lines = text.split(/\r?\n/);
  return lines.flatMap((line, index) => {
    const name = /^\s*(?:export\s+)?([\w.-]+)\s*=/.exec(line)?.[1];
    if (name === undefined || !Object.hasOwn(values, name)) return [];
    const note = /^\s*#\s*(.*)$/.exec(lines[index - 1] ?? '')?.[1] ?? '';
    return [{ name, value: values[name], note }];
  });
}

/** Creates .env from .env.example if it is missing. */
export function makeSettingsFile(root) {
  const file = path.join(root, '.env');
  if (!existsSync(file)) copyFileSync(`${file}.example`, file);
}

/** Reads .env. `missing` lists the settings without a value. */
export function readSettings(root) {
  const file = path.join(root, '.env');
  const example = readSettingsFile(readFileSync(`${file}.example`, 'utf8'));
  const own = existsSync(file) ? readSettingsFile(readFileSync(file, 'utf8')) : [];
  // Environment variables take precedence over the file, as they do in the server.
  const getValue = (name) => process.env[name]?.trim() || own.find((one) => one.name === name)?.value.trim() || '';
  const missing = example.map(({ name }) => name).filter((name) => name !== NOT_NEEDED_TO_START && !getValue(name));
  return { getValue, missing, hideValues: createHider(own, example) };
}

/**
 * Replaces values from .env in a text with their names, including a password on its own. The other parts of a URL stay
 * visible, because a database often shares its name with a file. Values that also appear in .env.example aren't secret.
 */
function createHider(own, example) {
  const known = new Set(example.map(({ value }) => value));
  const secrets = own
    .filter(({ value }) => !known.has(value))
    .flatMap(({ name, value }) => [value, PASSWORD.exec(value)?.[1] ?? ''].map((part) => ({ name, part })))
    .filter(({ part }) => part.length >= SHORTEST_SECRET)
    .sort((one, other) => other.part.length - one.part.length);
  return (text) => secrets.reduce((hidden, { name, part }) => hidden.replaceAll(part, `<${name}>`), text);
}

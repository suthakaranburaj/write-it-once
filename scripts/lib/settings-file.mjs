import { copyFileSync, existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { parseEnv } from 'node:util';

// --test-db writes this one by itself.
const NOT_NEEDED_TO_START = 'TEST_DATABASE_URL';
const SHORTEST_SECRET = 6;
// postgresql://user:password@server. A password can hold an @ itself.
const PASSWORD = /^[\w+.-]+:\/\/[^:/@]*:(.+)@/;

/** Gives every setting of an .env file with the comment line right above it. */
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

/** Makes .env from .env.example when it is missing. */
export function makeSettingsFile(root) {
  const file = path.join(root, '.env');
  if (!existsSync(file)) copyFileSync(`${file}.example`, file);
}

/** Reads .env. `missing` names the settings without a value. */
export function readSettings(root) {
  const file = path.join(root, '.env');
  const example = readSettingsFile(readFileSync(`${file}.example`, 'utf8'));
  const own = existsSync(file) ? readSettingsFile(readFileSync(file, 'utf8')) : [];
  // A setting that the computer itself has wins over the file, the same as in the server.
  const getValue = (name) => process.env[name]?.trim() || own.find((one) => one.name === name)?.value.trim() || '';
  const missing = example.map(({ name }) => name).filter((name) => name !== NOT_NEEDED_TO_START && !getValue(name));
  return { getValue, missing, hideValues: createHider(own, example) };
}

/**
 * Replaces the values of .env in a text by their names, and also a password alone. The other parts of an address stay,
 * because a database often has the same name as a file. What also stands in .env.example is no secret.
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

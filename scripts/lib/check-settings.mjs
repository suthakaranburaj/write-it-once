import { messages } from './messages.mjs';
import { readSettingsFile } from './settings-file.mjs';

// Set by the operating system, the test runner or Next.js.
const NOT_OURS = new Set(['NODE_ENV', 'CI', 'NEXT_RUNTIME']);
const TEST_FILE = /\.test\.[jt]sx?$|(^|\/)tests\//;
// Skips assignments and placeholder names in comments, such as process.env.NEXT_PUBLIC_...
const READ_IN_CODE = /process\.env(?:\.(\w*[^\W_])\b|\[['"](\w+)['"]\])(?!\s*=[^=])/g;
const SERVER_SETTINGS = 'server/src/settings.ts';
// Matches an entry of the schema in server/src/settings.ts, such as SERVER_PORT: z.coerce.number().
const IN_SERVER_LIST = /^\s+([A-Z][A-Z0-9_]*):\s*z\b/gm;

const NEVER_PUBLIC = /SECRET|PASSWORD|DATABASE/;
const NEEDS_REASON = /KEY|TOKEN/;

/** Compares the settings used in the code with .env.example. `sources` are `{ file, text }`. Values are never shown. */
export function findWrongSettings({ sources, example }) {
  const listed = readSettingsFile(example);
  const names = new Set(listed.map(({ name }) => name));
  const used = findUsed(sources);
  const isMentioned = (name) => sources.some(({ text }) => new RegExp(`\\b${name}\\b`).test(text));
  return [
    ...[...used].filter(([name]) => !names.has(name)).map(([name, file]) => messages.settings.notListed(name, file)),
    ...listed.flatMap(({ name, note }) => [
      ...(isMentioned(name) ? [] : [messages.settings.unused(name)]),
      ...(note ? [] : [messages.settings.noNote(name)]),
    ]),
  ];
}

/** Returns each setting the code reads, with the first file that reads it. */
function findUsed(sources) {
  const used = new Map();
  for (const { file, text } of sources) {
    if (TEST_FILE.test(file)) continue;
    const found = [...text.matchAll(READ_IN_CODE), ...(file === SERVER_SETTINGS ? text.matchAll(IN_SERVER_LIST) : [])];
    for (const [, name, quotedName] of found) {
      const own = name ?? quotedName;
      if (!NOT_OURS.has(own) && !used.has(own)) used.set(own, file);
    }
  }
  return used;
}

/** Finds settings that are exposed to the browser but look like secrets. */
export function findPublicSecrets(example) {
  return readSettingsFile(example)
    .filter(({ name }) => name.startsWith('NEXT_PUBLIC_'))
    .flatMap(({ name, note }) => {
      if (NEVER_PUBLIC.test(name)) return [messages.settings.neverPublic(name)];
      const hasReason = /^public:\s*\S/.test(note);
      return NEEDS_REASON.test(name) && !hasReason ? [messages.settings.needsReason(name)] : [];
    });
}

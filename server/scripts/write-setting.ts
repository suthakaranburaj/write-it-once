import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const ENV_FILE = fileURLToPath(new URL('../../.env', import.meta.url));

/** Writes one setting to .env and leaves every other line untouched. The value is never printed. */
export function writeSetting(name: string, value: string): void {
  const text = readFileSync(ENV_FILE, 'utf8');
  const line = `${name}="${value}"`;
  const existing = new RegExp(`^${name}=.*$`, 'm');
  const end = text === '' || text.endsWith('\n') ? '' : '\n';
  // A replacer function, because `$` in a password has a special meaning in a replacement string.
  writeFileSync(ENV_FILE, existing.test(text) ? text.replace(existing, () => line) : `${text}${end}${line}\n`);
}

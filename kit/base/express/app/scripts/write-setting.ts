import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const ENV_FILE = fileURLToPath(new URL('../../.env', import.meta.url));

/** Writes one setting into .env and leaves every other line as it is. It never shows the value. */
export function writeSetting(name: string, value: string): void {
  const text = readFileSync(ENV_FILE, 'utf8');
  const line = `${name}="${value}"`;
  const existing = new RegExp(`^${name}=.*$`, 'm');
  const end = text === '' || text.endsWith('\n') ? '' : '\n';
  // As a function, because a $ in a password has a special meaning in a replacement text.
  writeFileSync(ENV_FILE, existing.test(text) ? text.replace(existing, () => line) : `${text}${end}${line}\n`);
}

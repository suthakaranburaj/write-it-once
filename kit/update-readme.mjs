// Writes the part about the skill packs into kit/docs/skills.md, from kit/lib/packs.json: node kit/update-readme.mjs [--check]
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { runScript, updateWrittenFile } from '../scripts/lib/written-file.mjs';
import { explainAllTools, explainPacks } from './lib/next-steps.mjs';
import packs from './lib/packs.json' with { type: 'json' };

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const FILE = 'kit/docs/skills.md';
const PLACE = /(<!-- packs -->\n)[^]*(<!-- \/packs -->)/;

await runScript(() => {
  const text = readFileSync(path.join(ROOT, FILE), 'utf8');
  const part = ['', ...explainPacks(packs.skills), '', ...explainAllTools(packs.skills), '', ''].join('\n');
  // A function, because a $ in the text would mean something else in a plain replacement.
  const content = text.replace(PLACE, (_, start, end) => `${start}${part}${end}`);
  updateWrittenFile({ root: ROOT, file: FILE, content, command: 'node kit/update-readme.mjs' });
});

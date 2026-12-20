import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

/** Says where this project is and which parts it has. The answers of setup are in kit.config.json. */
export function readProject() {
  const root = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
  const config = JSON.parse(readFileSync(path.join(root, 'kit.config.json'), 'utf8'));
  return {
    root,
    name: config.name,
    database: config.database,
    hasFrontend: config.frontend,
    hasTests: config.tests,
  };
}

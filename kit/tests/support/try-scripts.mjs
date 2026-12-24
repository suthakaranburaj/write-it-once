import { spawnSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';

/** Runs a project's scripts, and changes its files only for the duration of a test. */
export function createScriptRunner(project) {
  const changed = new Map();
  const inProject = (file) => path.join(project, file);
  return {
    read: (file) => readFileSync(inProject(file), 'utf8'),
    run(script, ...options) {
      const { status, stdout, stderr } = spawnSync(process.execPath, [`scripts/${script}.mjs`, ...options], {
        cwd: project,
        encoding: 'utf8',
      });
      return { status, output: (stdout + stderr).trim() };
    },
    change(file, makeNew) {
      const old = readFileSync(inProject(file), 'utf8');
      if (!changed.has(file)) changed.set(file, old);
      writeFileSync(inProject(file), makeNew(old));
    },
    undoChanges() {
      for (const [file, old] of changed) writeFileSync(inProject(file), old);
      changed.clear();
    },
  };
}

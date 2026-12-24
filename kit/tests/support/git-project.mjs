import { spawnSync } from 'node:child_process';
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';

const AUTHOR = ['-c', 'user.name=Test', '-c', 'user.email=test@example.com'];

/** Turns a project into a Git repository for the duration of the tests. */
export function createRepository(project) {
  const added = new Set();
  // Otherwise Git would fall back to the kit's own repository when the project has none, and reset that one.
  const env = { ...process.env, GIT_CEILING_DIRECTORIES: path.dirname(project) };
  const git = (...options) => {
    const { status, stdout, stderr } = spawnSync('git', [...AUTHOR, ...options], {
      cwd: project,
      encoding: 'utf8',
      env,
    });
    return { status, output: stdout + stderr };
  };
  const remove = () => rmSync(path.join(project, '.git'), { recursive: true, force: true });
  return {
    git,
    remove,
    start() {
      remove();
      git('init', '--quiet', '--initial-branch=main');
      git('config', 'core.autocrlf', 'false');
      git('add', '--all');
      return git('commit', '--quiet', '--no-verify', '--message=feat: start');
    },
    /** Writes a new file, which removeAdded deletes again. */
    add(file, text) {
      added.add(file);
      mkdirSync(path.dirname(path.join(project, file)), { recursive: true });
      writeFileSync(path.join(project, file), text);
    },
    removeAdded() {
      for (const file of added) rmSync(path.join(project, file), { force: true });
      added.clear();
    },
  };
}

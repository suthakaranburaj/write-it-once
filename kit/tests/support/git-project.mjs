import { spawnSync } from 'node:child_process';
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';

const AUTHOR = ['-c', 'user.name=Test', '-c', 'user.email=test@example.com'];

/** Makes a Git repository out of a project, for as long as the tests need it. */
export function createRepository(project) {
  const added = new Set();
  // Without this, Git would take the repository of the kit itself when the project has none, and reset that one.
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
    /** Writes a new file, which removeAdded takes away again. */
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

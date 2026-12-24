// npm runs this after each install, as the "prepare" script. A problem here never fails the install.
import { spawnSync } from 'node:child_process';
import { chmodSync } from 'node:fs';
import path from 'node:path';
import { openRepository } from './changes.mjs';
import { readProject } from './project.mjs';
import { runTool } from './run-tool.mjs';

const HOOKS = '.githooks';

try {
  const { root, database } = readProject();
  if (openRepository(root)) turnGitChecksOn(root);
  if (database !== 'mongodb') {
    const { exitCode, output } = await runTool('prisma', ['generate'], { cwd: path.join(root, 'server') });
    if (exitCode !== 0) console.error(output);
  }
} catch (error) {
  console.error(error.message);
}

function turnGitChecksOn(root) {
  spawnSync('git', ['config', 'core.hooksPath', HOOKS], { cwd: root, windowsHide: true });
  // Files copied from Windows lose their executable bit, and Linux and macOS then ignore the hooks.
  for (const name of ['pre-commit', 'commit-msg']) chmodSync(path.join(root, HOOKS, name), 0o755);
}

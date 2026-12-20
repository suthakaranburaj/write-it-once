// npm runs this after each install, as "prepare" in package.json. A problem here never stops the install.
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
  // A copy made on Windows doesn't know that these files are programs, and then Linux and Mac leave them out.
  for (const name of ['pre-commit', 'commit-msg']) chmodSync(path.join(root, HOOKS, name), 0o755);
}

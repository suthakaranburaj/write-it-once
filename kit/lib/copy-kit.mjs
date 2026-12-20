import { spawnSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync } from 'node:fs';
import path from 'node:path';
import { REPOSITORY } from './try-project.mjs';

/** Copies the kit as a student gets it: without its history, and without what Git ignores. */
export function copyKit(targetFolder) {
  const { stdout } = spawnSync('git', ['ls-files', '-z', '--cached', '--others', '--exclude-standard'], {
    cwd: REPOSITORY,
    encoding: 'utf8',
    windowsHide: true,
  });
  for (const file of stdout.split('\0').filter((name) => name && existsSync(path.join(REPOSITORY, name)))) {
    const target = path.join(targetFolder, file);
    mkdirSync(path.dirname(target), { recursive: true });
    copyFileSync(path.join(REPOSITORY, file), target);
  }
}

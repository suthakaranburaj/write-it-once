import { mkdir, readFile, rm, rmdir, writeFile } from 'node:fs/promises';
import path from 'node:path';

// The files written by the last run, so that the next one removes only those that are no longer needed.
const FILE_LIST = '.run/assembled-files.json';

/**
 * Writes the files of a project and deletes those from the last run that are no longer part of it. `readyFiles` came
 * with the kit and count as written by an earlier run.
 */
export async function writeProjectFiles(targetFolder, files, readyFiles = []) {
  await removeOldFiles(targetFolder, files, readyFiles);
  await writeProjectFile(targetFolder, FILE_LIST, `${JSON.stringify([...files.keys()].sort(), null, 2)}\n`);
  for (const [file, content] of files) await writeProjectFile(targetFolder, file, content);
}

async function removeOldFiles(targetFolder, files, readyFiles) {
  const lastRun = await readFile(path.join(targetFolder, FILE_LIST), 'utf8').catch(() => '[]');
  const old = new Set([...readyFiles, ...JSON.parse(lastRun)]);
  for (const file of [...old].filter((name) => !files.has(name))) {
    await rm(path.join(targetFolder, file), { force: true });
    await removeEmptyFolders(targetFolder, path.posix.dirname(file));
  }
}

/** Empty folders can cause problems: Prisma fails on a migration folder without a file. */
async function removeEmptyFolders(targetFolder, folder) {
  for (let current = folder; current !== '.'; current = path.posix.dirname(current)) {
    const isRemoved = await rmdir(path.join(targetFolder, current)).then(
      () => true,
      () => false,
    );
    if (!isRemoved) return;
  }
}

async function writeProjectFile(targetFolder, file, content) {
  const target = path.join(targetFolder, file);
  await mkdir(path.dirname(target), { recursive: true });
  await writeFile(target, content);
}

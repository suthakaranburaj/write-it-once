import { mkdir, readFile, rm, rmdir, writeFile } from 'node:fs/promises';
import path from 'node:path';

// The files of the last run, so that the next one removes what the parts no longer have and nothing else.
const FILE_LIST = '.run/assembled-files.json';

/**
 * Writes the files of a project, and removes the ones that the last run wrote and this one doesn't have. `readyFiles`
 * are files that the kit put there itself. They count like those of a run.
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

/** An empty folder can do harm: Prisma stops at a migration folder without a file. */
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

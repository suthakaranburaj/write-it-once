// Regenerates the ready project in the main folder from kit/base/: node kit/update-ready.mjs
// It is installed in .try/ready first, so that the lockfile and the generated files come from the real tools.
import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { LIST_FILE, listReadyFiles, READY_ANSWERS, readFileList, readReadyFiles } from './lib/ready-project.mjs';
import { buildTryProject, REPOSITORY } from './lib/try-project.mjs';
import { writeProjectFiles } from './lib/write-project-files.mjs';

const targetFolder = path.join(REPOSITORY, '.try/ready');
const exitCode = await buildTryProject({ targetFolder, ...READY_ANSWERS });
if (exitCode === 0) {
  const names = listReadyFiles(await readReadyFiles());
  const files = new Map(names.map((file) => [file, readFileSync(path.join(targetFolder, file))]));
  await writeProjectFiles(REPOSITORY, files, readFileList(REPOSITORY));
  writeFileSync(path.join(REPOSITORY, LIST_FILE), `${JSON.stringify(names, null, 2)}\n`);
  console.log(`Updated the ready project in the main folder: ${names.length} files.`);
}
process.exitCode = exitCode;

import path from 'node:path';
import { layOutTryProject, REPOSITORY } from '../../lib/try-project.mjs';

/** Three databases, each with and without the frontend, and once without tests and with the rules for ML. */
export const ALL_CHOICES = [
  { database: 'postgresql', hasFrontend: true, hasTests: true },
  { database: 'postgresql', hasFrontend: false, hasTests: true },
  { database: 'sqlite', hasFrontend: true, hasTests: true },
  { database: 'sqlite', hasFrontend: true, hasTests: false, hasMlRules: true },
  { database: 'sqlite', hasFrontend: false, hasTests: true },
  { database: 'mongodb', hasFrontend: true, hasTests: true },
  { database: 'mongodb', hasFrontend: false, hasTests: true },
];

export const describeChoice = ({ database, hasFrontend, hasTests }) =>
  [database, hasFrontend ? 'with the frontend' : 'without the frontend', ...(hasTests ? [] : ['without tests'])].join(
    ' ',
  );

/** Puts the files of a project together, without installing it, and gives its folder. */
export async function layOut(choice) {
  const targetFolder = path.join(REPOSITORY, '.try/files', describeChoice(choice).replaceAll(' ', '-'));
  await layOutTryProject({ targetFolder, ...choice });
  return targetFolder;
}

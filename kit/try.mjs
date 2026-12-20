// Puts a project together in .try/ and runs a command in it, for building the kit:
// node kit/try.mjs <postgresql|sqlite|mongodb> [--frontend] [--no-tests] [--fixtures] [-- <command>]
import { runSteps } from './lib/run-steps.mjs';
import { buildTryProject, getTryFolder } from './lib/try-project.mjs';

const FLAGS = ['--frontend', '--no-tests', '--fixtures'];

function readArguments(all) {
  const end = all.includes('--') ? all.indexOf('--') : all.length;
  const [database, ...flags] = all.slice(0, end);
  const unknown = flags.filter((flag) => !FLAGS.includes(flag));
  if (!['postgresql', 'sqlite', 'mongodb'].includes(database) || unknown.length > 0) {
    throw new Error(
      'Use: node kit/try.mjs <postgresql|sqlite|mongodb> [--frontend] [--no-tests] [--fixtures] [-- <command>]',
    );
  }
  const [hasFrontend, hasNoTests, hasFixtures] = FLAGS.map((flag) => flags.includes(flag));
  return { database, hasFrontend, hasTests: !hasNoTests, hasFixtures, command: all.slice(end + 1) };
}

try {
  const { command, ...choices } = readArguments(process.argv.slice(2));
  const targetFolder = getTryFolder(choices);
  const exitCode = await buildTryProject({ targetFolder, ...choices });
  process.exitCode = exitCode === 0 && command.length > 0 ? await runSteps([command], targetFolder) : exitCode;
} catch (error) {
  console.error(error.message);
  process.exitCode = 2;
}

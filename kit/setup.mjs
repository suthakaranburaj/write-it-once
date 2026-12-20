// Turns this copy of the kit into a project. The skill "setup" asks the questions and runs this with the answers.
import { checkNodeVersion } from '../scripts/lib/node-version.mjs';

const { isSupported, line } = checkNodeVersion(process.versions.node);
if (isSupported) {
  // Loaded only now, because an old Node.js can't even read these files.
  const { runSetup } = await import('./lib/run-setup.mjs');
  process.exitCode = await runSetup(process.argv.slice(2));
} else {
  console.error(line);
  process.exitCode = 2;
}

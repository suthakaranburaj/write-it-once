// Turns this copy of the kit into a project. The "setup" skill asks the questions and passes the answers as options.
import { checkNodeVersion } from '../scripts/lib/node-version.mjs';

const { isSupported, line } = checkNodeVersion(process.versions.node);
if (isSupported) {
  // Imported dynamically, because an outdated Node.js can't even parse these files.
  const { runSetup } = await import('./lib/run-setup.mjs');
  process.exitCode = await runSetup(process.argv.slice(2));
} else {
  console.error(line);
  process.exitCode = 2;
}

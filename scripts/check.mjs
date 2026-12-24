// Checks the whole project: node scripts/check.mjs [--staged | --commit-message <file> | --changes | --unused]
import { checkNodeVersion } from './lib/node-version.mjs';

const { isSupported, line } = checkNodeVersion(process.versions.node);
if (isSupported) {
  // Imported dynamically, because an outdated Node.js can't even parse these files.
  const { runCheck } = await import('./lib/check-project.mjs');
  process.exitCode = await runCheck(process.argv.slice(2));
} else {
  console.error(line);
  process.exitCode = 2;
}

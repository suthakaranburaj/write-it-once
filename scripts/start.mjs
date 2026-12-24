// Starts the whole project: node scripts/start.mjs [--background | --stop | --seed | --test-db]
import { checkNodeVersion } from './lib/node-version.mjs';

const { isSupported, line } = checkNodeVersion(process.versions.node);
if (isSupported) {
  // Imported dynamically, because an outdated Node.js can't even parse these files.
  const { runStart } = await import('./lib/start-project.mjs');
  process.exitCode = await runStart(process.argv.slice(2));
} else {
  console.error(line);
  process.exitCode = 2;
}

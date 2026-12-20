// Starts the whole project: node scripts/start.mjs [--background | --stop | --seed | --test-db]
import { checkNodeVersion } from './lib/node-version.mjs';

const { isSupported, line } = checkNodeVersion(process.versions.node);
if (isSupported) {
  // Loaded only now, because an old Node.js can't even read these files.
  const { runStart } = await import('./lib/start-project.mjs');
  process.exitCode = await runStart(process.argv.slice(2));
} else {
  console.error(line);
  process.exitCode = 2;
}

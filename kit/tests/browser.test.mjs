// Runs the browser test of a project. This computer needs an installed Chrome or Edge for it.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { once } from 'node:events';
import { createServer } from 'node:net';
import path from 'node:path';
import { after, before, test } from 'node:test';
import { findBrowser } from '../../scripts/lib/browser.mjs';
import { buildTryProject, REPOSITORY } from '../lib/try-project.mjs';
import { createScriptRunner } from './support/try-scripts.mjs';

const SERVER_PORT = 4874;
const CLIENT_PORT = 3874;
const targetFolder = path.join(REPOSITORY, '.try', 'Mess Menü app (1)');
const { run, change, undoChanges } = createScriptRunner(targetFolder);

before(async () => {
  const choices = { database: 'sqlite', hasFrontend: true, hasTests: true, name: 'Mess Menü app' };
  assert.equal(await buildTryProject({ targetFolder, ...choices }), 0);
  change('.env', (text) =>
    text
      .replace(/^SERVER_PORT=.*$/m, `SERVER_PORT=${SERVER_PORT}`)
      .replace(/^CLIENT_PORT=.*$/m, `CLIENT_PORT=${CLIENT_PORT}`),
  );
});
after(() => {
  run('start', '--stop');
  undoChanges();
});

function runBrowserTests() {
  const { status, stdout, stderr } = spawnSync(process.execPath, ['node_modules/@playwright/test/cli.js', 'test'], {
    cwd: targetFolder,
    encoding: 'utf8',
    // Also on GitHub with the Chrome of the computer, as a student runs it.
    env: { ...process.env, CI: '' },
  });
  return { status, output: stdout + stderr };
}
const getWebsiteStatus = () =>
  fetch(`http://localhost:${CLIENT_PORT}/`).then(
    ({ status }) => status,
    () => null,
  );

test('finds Chrome first, then Edge, and nothing when there is neither', () => {
  const find = (pattern) => findBrowser((file) => pattern.test(file));
  assert.equal(find(/chrome|edge/i), 'chrome');
  assert.equal(find(/edge/i), 'msedge');
  assert.equal(find(/firefox/i), null);
  assert.notEqual(findBrowser(), null);
});

test('starts the project, opens its page in a browser and stops it again', async () => {
  const { status, output } = runBrowserTests();
  assert.equal(status, 0, output);
  assert.match(output, /1 passed/);
  assert.equal(await getWebsiteStatus(), null);
});

test('uses the project that runs already, and leaves it on', async () => {
  const start = run('start', '--background');
  assert.equal(start.status, 0, start.output);
  const { status, output } = runBrowserTests();
  assert.equal(status, 0, output);
  assert.equal(await getWebsiteStatus(), 200);
  run('start', '--stop');
});

test('never tests the website of another project, and says whose port it is', async () => {
  const other = createServer().listen(CLIENT_PORT, '127.0.0.1');
  await once(other, 'listening');
  const { status, output } = runBrowserTests();
  other.close();
  assert.notEqual(status, 0, output);
  assert.match(output, new RegExp(`Port ${CLIENT_PORT} is used .*CLIENT_PORT in \\.env`));
});

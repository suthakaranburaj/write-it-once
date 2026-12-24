// The main folder of the kit is a finished project, so that it runs right after a clone.
import assert from 'node:assert/strict';
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { copyKit } from '../lib/copy-kit.mjs';
import { LIST_FILE, listReadyFiles, readReadyFiles } from '../lib/ready-project.mjs';
import { runSteps } from '../lib/run-steps.mjs';
import { REPOSITORY } from '../lib/try-project.mjs';
import { createScriptRunner } from './support/try-scripts.mjs';

// npm writes this one new. The test below installs from it.
const LOCK_FILE = 'package-lock.json';

test('the ready project is what setup writes without an option', async () => {
  const files = await readReadyFiles();
  const isSame = ([file, content]) => {
    const own = path.join(REPOSITORY, file);
    return existsSync(own) && readFileSync(own).equals(Buffer.from(content));
  };
  const different = [...files].filter(([file]) => file !== LOCK_FILE).filter((entry) => !isSame(entry));
  assert.deepEqual(
    different.map(([file]) => file),
    [],
    'Run: node kit/update-ready.mjs',
  );
  const list = JSON.parse(readFileSync(path.join(REPOSITORY, LIST_FILE), 'utf8'));
  assert.deepEqual(list, listReadyFiles(files), 'Run: node kit/update-ready.mjs');
  assert.deepEqual(
    list.filter((file) => !existsSync(path.join(REPOSITORY, file))),
    [],
  );
});

test('it installs and runs right after the clone, without setup', async () => {
  const folder = mkdtempSync(path.join(tmpdir(), 'ready-'));
  const { run, change } = createScriptRunner(folder);
  copyKit(folder);
  // Other ports than the usual ones, so that a project that runs on this computer is not in the way.
  change('.env.example', (text) =>
    text.replace(/^SERVER_PORT=.*$/m, 'SERVER_PORT=4874').replace(/^CLIENT_PORT=.*$/m, 'CLIENT_PORT=3874'),
  );
  try {
    assert.equal(await runSteps([['npm', 'ci', '--no-audit', '--no-fund', '--loglevel=error']], folder), 0);
    const { status, output } = run('start', '--background');
    assert.equal(status, 0, output);
    const health = await fetch('http://127.0.0.1:4874/api/v1/health');
    assert.equal(health.status, 200);
    const page = await fetch('http://localhost:3874');
    assert.match(await page.text(), /My app/);
    // The checks would look at the files of the kit too, and find hundreds of bad examples.
    const check = run('check');
    assert.equal(check.status, 2);
    assert.match(check.output, /setup/);
    for (const script of ['helper-list', 'api-types']) {
      const { status: isOld, output: text } = run(script, '--check');
      assert.equal(isOld, 0, `${text}\nRun: node kit/update-ready.mjs`);
    }
  } finally {
    run('start', '--stop');
    rmSync(folder, { recursive: true, force: true, maxRetries: 10, retryDelay: 500 });
  }
});

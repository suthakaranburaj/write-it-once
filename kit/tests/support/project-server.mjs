import assert from 'node:assert/strict';
import { spawn, spawnSync } from 'node:child_process';
import { once } from 'node:events';
import path from 'node:path';
import { setTimeout as wait } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';

export const REPOSITORY = fileURLToPath(new URL('../../..', import.meta.url));

/** Puts a project with this database together in .try/, and runs its scripts and its server. */
export function createProjectServer(database, { port, env = {} }) {
  const folder = path.join(REPOSITORY, '.try', database, 'server');
  const settings = { cwd: folder, env: { ...process.env, SERVER_PORT: String(port), ...env } };
  let server;

  async function ask(address) {
    const answer = await fetch(`http://127.0.0.1:${port}/api/v1${address}`, { signal: AbortSignal.timeout(20_000) });
    return { status: answer.status, body: await answer.json() };
  }

  return {
    ask,
    assemble() {
      const { status, stderr } = spawnSync(process.execPath, ['kit/try.mjs', database], {
        cwd: REPOSITORY,
        encoding: 'utf8',
      });
      assert.equal(status, 0, stderr);
    },
    runScript(name, moreEnv = {}) {
      const options = { cwd: folder, env: { ...settings.env, ...moreEnv }, encoding: 'utf8' };
      return spawnSync(process.execPath, ['--import', 'tsx', `scripts/${name}.ts`], options);
    },
    start() {
      server = spawn(process.execPath, ['--import', 'tsx', 'src/main.ts'], { ...settings, stdio: 'ignore' });
    },
    async stop() {
      if (!server || server.exitCode !== null || server.signalCode !== null) return;
      server.kill('SIGKILL');
      await once(server, 'exit');
    },
    isRunning: () => server.exitCode === null,
    /** Asks again until the answer has this status. */
    async waitForStatus(address, status, seconds) {
      const start = performance.now();
      for (;;) {
        const answer = await ask(address).catch((error) => ({ status: error.message }));
        if (answer.status === status) return;
        const passed = (performance.now() - start) / 1000;
        assert.ok(passed < seconds, `${address} still gives ${answer.status} after ${seconds} seconds`);
        await wait(250);
      }
    },
    /** The database is gone: a request gets the one clean error in time, and the server keeps running. */
    async checkOutage() {
      const start = performance.now();
      const { status, body } = await ask('/notes');
      assert.ok(performance.now() - start < 12_000);
      assert.equal(status, 500);
      const { request_id: requestId, ...answer } = body;
      assert.match(requestId, /^[\da-f-]{36}$/);
      assert.deepEqual(answer, {
        success: false,
        status_code: 500,
        message: 'Something went wrong. Please try again.',
        data: null,
        errors: [],
      });
      assert.equal((await ask('/health')).status, 503);
      assert.ok(this.isRunning());
    },
  };
}

// Needs the internet for the first install, and starts the local PostgreSQL.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { after, before, test } from 'node:test';
import { startPostgres, stopPostgres, useDatabase } from '../local-postgres.mjs';
import { createProjectServer, REPOSITORY } from './support/project-server.mjs';

const server = createProjectServer('postgresql', { port: 4871 });

before(async () => {
  await startPostgres();
  await useDatabase((client) => client.query('DROP DATABASE notes WITH (FORCE)'));
  const update = ['kit/try.mjs', 'postgresql', '--', 'npm', 'run', 'database:update', '-w', 'server'];
  const { status, stderr } = spawnSync(process.execPath, update, { cwd: REPOSITORY, encoding: 'utf8' });
  assert.equal(status, 0, stderr);
});
after(async () => {
  await server.stop();
  await stopPostgres();
});

test('the seed adds six notes, but only once', () => {
  for (const text of [/6 example notes/, /has notes already/]) {
    const { status, stdout, stderr } = server.runScript('seed');
    assert.equal(status, 0, stderr);
    assert.match(stdout, text);
  }
});

test('the server lives through an outage of the database and works again by itself', async () => {
  server.start();
  await server.waitForStatus('/health', 200, 20);
  assert.equal((await server.ask('/notes')).body.data.length, 6);
  await stopPostgres();
  await server.checkOutage();
  await startPostgres();
  await server.waitForStatus('/notes', 200, 15);
  await server.waitForStatus('/health', 200, 15);
});

test('the server can start before the database does', async () => {
  await server.stop();
  await stopPostgres();
  server.start();
  await server.waitForStatus('/health', 503, 20);
  await startPostgres();
  await server.waitForStatus('/notes', 200, 15);
});

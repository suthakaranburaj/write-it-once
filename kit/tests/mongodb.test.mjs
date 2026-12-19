// Needs the internet for the first install, and downloads the MongoDB for tests once.
import assert from 'node:assert/strict';
import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { after, before, test } from 'node:test';
import { deleteMongodbData, MONGODB_URL, startMongodb, stopMongodb } from './support/local-mongodb.mjs';
import { createProjectServer, REPOSITORY } from './support/project-server.mjs';

const server = createProjectServer('mongodb', { port: 4872, env: { DATABASE_URL: MONGODB_URL } });

before(async () => {
  server.assemble();
  await deleteMongodbData();
});
after(async () => {
  await server.stop();
  await deleteMongodbData();
});

test('a script says it in one line and shows no password when the address is wrong', () => {
  const wrongOnes = [
    'mongodb://me:my-password@127.0.0.1:1/notes',
    'mongodb://me:my-password@@x',
    'postgres://me:my-password@x/y',
  ];
  for (const wrongUrl of wrongOnes) {
    const { status, stdout, stderr } = server.runScript('update-database', { DATABASE_URL: wrongUrl });
    assert.equal(status, 1, stderr);
    assert.match(stderr, /Cannot connect to the database. Please check DATABASE_URL/);
    assert.doesNotMatch(stdout + stderr, /my-password|\n\s+at /);
  }
});

test('a MongoDB without a replica set works, and a transaction says what is missing', async () => {
  await startMongodb({ hasReplicaSet: false });
  assert.equal(server.runScript('update-database').status, 0);
  const { status, stderr } = server.runScript('seed');
  assert.equal(status, 1);
  assert.match(stderr, /need a MongoDB with a replica set/);
  await deleteMongodbData();
});

test('the server can start before the database does', async () => {
  server.start();
  await server.waitForStatus('/health', 503, 20);
  await startMongodb({ hasReplicaSet: true });
  await server.waitForStatus('/notes', 200, 20);
  await server.waitForStatus('/health', 200, 15);
});

test('the update can run twice, and the seed adds six notes only once', async () => {
  for (const text of [/6 example notes/, /has notes already/]) {
    const update = server.runScript('update-database');
    assert.equal(update.status, 0, update.stderr);
    const { status, stdout, stderr } = server.runScript('seed');
    assert.equal(status, 0, stderr);
    assert.match(stdout, text);
  }
});

test('the tests get a database beside the real one', async () => {
  const file = path.join(REPOSITORY, '.try/mongodb/.env');
  const before = await readFile(file, 'utf8');
  try {
    const { status, stdout, stderr } = server.runScript('create-test-database');
    assert.equal(status, 0, stderr);
    assert.match(stdout, /notes_test is ready/);
    assert.ok((await readFile(file, 'utf8')).includes(`TEST_DATABASE_URL="${MONGODB_URL}_test"\n`));
  } finally {
    await writeFile(file, before);
  }
});

test('the server lives through an outage of the database and works again by itself', async () => {
  assert.equal((await server.ask('/notes')).body.data.length, 6);
  await stopMongodb();
  await server.checkOutage();
  await startMongodb({ hasReplicaSet: true });
  await server.waitForStatus('/notes', 200, 20);
  assert.equal((await server.ask('/notes')).body.data.length, 6);
});

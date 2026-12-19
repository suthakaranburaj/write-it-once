// Needs the internet for the first install, and starts the local PostgreSQL.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { after, before, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { getDatabaseUrl, stopPostgres, useDatabase } from '../local-postgres.mjs';

const REPOSITORY = fileURLToPath(new URL('../..', import.meta.url));
const ENV_FILE = path.join(REPOSITORY, '.try/postgresql/.env');

const run = (cwd, ...options) => spawnSync(process.execPath, options, { cwd, encoding: 'utf8' });
const runScript = (database = 'postgresql') =>
  run(path.join(REPOSITORY, '.try', database, 'server'), '--import', 'tsx', 'scripts/create-test-database.ts');

async function reset({ databaseUrl }) {
  await useDatabase(async (client) => {
    for (const name of ['shop', 'shop_test']) await client.query(`DROP DATABASE IF EXISTS ${name} WITH (FORCE)`);
    await client.query('CREATE DATABASE shop');
    await client.query('DROP ROLE IF EXISTS student');
    await client.query("CREATE ROLE student LOGIN PASSWORD 'local-only'");
  });
  await writeFile(
    ENV_FILE,
    `SERVER_PORT=4000\r\nDATABASE_URL="${databaseUrl}"\r\nTEST_DATABASE_URL=\r\nLOG_LEVEL=info\r\n`,
  );
}

before(() => {
  const { status, stderr } = run(REPOSITORY, 'kit/try.mjs', 'postgresql');
  assert.equal(status, 0, stderr);
});
after(stopPostgres);

test('makes the test database and writes its address into .env without showing it', async () => {
  await reset({ databaseUrl: getDatabaseUrl('shop') });
  for (const round of ['the database is new', 'the database exists already']) {
    const { status, stdout, stderr } = runScript();
    assert.equal(status, 0, `${round}: ${stderr}`);
    assert.match(stdout, /shop_test is ready/);
    assert.doesNotMatch(stdout + stderr, /local-only/);
    const lines = (await readFile(ENV_FILE, 'utf8')).split('\r\n');
    assert.deepEqual(lines.slice(2), [`TEST_DATABASE_URL="${getDatabaseUrl('shop_test')}"`, 'LOG_LEVEL=info', '']);
  }
  const { rows } = await useDatabase((client) => client.query("SELECT 1 FROM pg_database WHERE datname = 'shop_test'"));
  assert.equal(rows.length, 1);
});

test('says what to do when the server does not allow a second database', async () => {
  await reset({ databaseUrl: getDatabaseUrl('shop').replace('postgres:', 'student:') });
  const { status, stdout, stderr } = runScript();
  assert.equal(status, 1);
  assert.match(stderr, /Make one called shop_test/);
  assert.doesNotMatch(stdout + stderr, /local-only|\n\s+at /);
  assert.match(await readFile(ENV_FILE, 'utf8'), /^TEST_DATABASE_URL=\r$/m);
});

test('says it in one line and shows no password when the address is wrong', async () => {
  const address = getDatabaseUrl('shop');
  const wrongOnes = [
    'postgres:local-only@nowhere',
    'mysql://postgres:local-only@127.0.0.1/shop',
    address.replace(':local-only@', ':local-only-wrong@'),
    address.replace('55432', '1'),
    address.replace('/shop', ''),
  ];
  for (const databaseUrl of wrongOnes) {
    await reset({ databaseUrl });
    const { status, stdout, stderr } = runScript();
    assert.equal(status, 1, databaseUrl);
    assert.match(stderr, /DATABASE_URL/);
    assert.doesNotMatch(stdout + stderr, /local-only|\n\s+at /);
  }
});

test('with SQLite the tests get a file beside the real one', async () => {
  const { status, stderr } = run(REPOSITORY, 'kit/try.mjs', 'sqlite');
  assert.equal(status, 0, stderr);
  const file = path.join(REPOSITORY, '.try/sqlite/.env');
  await writeFile(file, 'DATABASE_URL="file:./data/shop.db"\nTEST_DATABASE_URL=\n');
  assert.equal(runScript('sqlite').status, 0);
  assert.equal(
    await readFile(file, 'utf8'),
    'DATABASE_URL="file:./data/shop.db"\nTEST_DATABASE_URL="file:./data/shop_test.db"\n',
  );
});

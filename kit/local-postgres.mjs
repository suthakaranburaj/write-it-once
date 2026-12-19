// A PostgreSQL only for building the kit: node kit/local-postgres.mjs start|stop
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { existsSync } from 'node:fs';
import { appendFile, mkdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import EmbeddedPostgres from 'embedded-postgres';

const FOLDER = fileURLToPath(new URL('../.try/postgres', import.meta.url));
const LOGIN = { user: 'postgres', password: 'local-only', port: 55432 };
const HOST = '127.0.0.1';

export const DATABASE_NAMES = ['notes', 'notes_test'];

/** Gives the address of one database on the local server. */
export function getDatabaseUrl(name) {
  return `postgresql://${LOGIN.user}:${LOGIN.password}@${HOST}:${LOGIN.port}/${name}`;
}

/** Starts the local PostgreSQL in the background and creates its databases. Does nothing when it runs already. */
export async function startPostgres() {
  const postgres = new EmbeddedPostgres({
    ...LOGIN,
    databaseDir: FOLDER,
    persistent: true,
    onLog: () => {},
    // "C.UTF-8" knows small and capital letters of every language. The plain "C" of Windows knows only English ones.
    initdbFlags: ['--encoding=UTF8', '--locale=C', '--locale-provider=builtin', '--builtin-locale=C.UTF-8'],
  });
  if (!existsSync(path.join(FOLDER, 'PG_VERSION'))) {
    await mkdir(path.dirname(FOLDER), { recursive: true });
    await postgres.initialise();
    const settings = `\nlisten_addresses = '${HOST}'\nport = ${LOGIN.port}\nunix_socket_directories = ''\n`;
    await appendFile(path.join(FOLDER, 'postgresql.conf'), settings);
  }
  if ((await runPgCtl('status')) !== 0) {
    const exitCode = await runPgCtl('start', '-w', '-l', path.join(FOLDER, 'server.log'));
    if (exitCode !== 0) throw new Error(`PostgreSQL did not start. See ${path.join(FOLDER, 'server.log')}`);
  }
  await createDatabases(postgres.getPgClient('postgres', HOST));
}

/** Stops the local PostgreSQL. Open connections are ended. */
export async function stopPostgres() {
  if ((await runPgCtl('status')) === 0) await runPgCtl('stop', '-w', '-m', 'fast');
}

async function createDatabases(client) {
  await client.connect();
  try {
    const { rows } = await client.query('SELECT datname FROM pg_database');
    const existing = rows.map((row) => row.datname);
    for (const name of DATABASE_NAMES.filter((wanted) => !existing.includes(wanted))) {
      await client.query(`CREATE DATABASE ${client.escapeIdentifier(name)}`);
    }
  } finally {
    await client.end();
  }
}

async function runPgCtl(command, ...options) {
  const system = process.platform === 'win32' ? 'windows' : process.platform;
  const { pg_ctl: pgCtl } = await import(`@embedded-postgres/${system}-${process.arch}`);
  // The server keeps the outputs it is started with, and a program that waits for their end would wait forever.
  const [exitCode] = await once(spawn(pgCtl, [command, '-D', FOLDER, ...options], { stdio: 'ignore' }), 'exit');
  return exitCode;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const command = process.argv[2];
  if (command === 'start') {
    await startPostgres();
    for (const name of DATABASE_NAMES) console.log(getDatabaseUrl(name));
  } else if (command === 'stop') await stopPostgres();
  else {
    console.error('Use: node kit/local-postgres.mjs start|stop');
    process.exitCode = 2;
  }
}

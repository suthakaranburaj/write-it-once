import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdir, rm } from 'node:fs/promises';
import { createRequire } from 'node:module';
import path from 'node:path';
import { setTimeout as wait } from 'node:timers/promises';
import { REPOSITORY } from './project-server.mjs';

const HOST = '127.0.0.1:55433';
const FOLDER = path.join(REPOSITORY, '.try/mongodb-data');
const ALREADY_STARTED = 23;
let running;

export const MONGODB_URL = `mongodb://${HOST}/notes`;

/** Starts a real MongoDB that can be stopped and started again with the same data. Needs the project in .try/mongodb. */
export async function startMongodb({ hasReplicaSet }) {
  const load = createRequire(path.join(REPOSITORY, '.try/mongodb/server/package.json'));
  const program = await load('mongodb-memory-server-core').MongoBinary.getPath();
  await mkdir(FOLDER, { recursive: true });
  const [address, port] = HOST.split(':');
  const options = ['--dbpath', FOLDER, '--bind_ip', address, '--port', port];
  running = spawn(program, [...options, ...(hasReplicaSet ? ['--replSet', 'local'] : [])], { stdio: 'ignore' });

  const { MongoClient } = load('mongodb');
  const client = new MongoClient(`mongodb://${HOST}`, { directConnection: true, serverSelectionTimeoutMS: 60_000 });
  try {
    const admin = client.db('admin');
    if (hasReplicaSet) {
      const replSetInitiate = { _id: 'local', members: [{ _id: 0, host: HOST }] };
      await admin.command({ replSetInitiate }).catch((error) => {
        if (error.code !== ALREADY_STARTED) throw error;
      });
    }
    while (!(await admin.command({ hello: 1 })).isWritablePrimary) await wait(100);
  } finally {
    await client.close();
  }
}

export async function stopMongodb() {
  if (!running || running.exitCode !== null || running.signalCode !== null) return;
  running.kill('SIGKILL');
  await once(running, 'exit');
}

export async function deleteMongodbData() {
  await stopMongodb();
  await rm(FOLDER, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
}

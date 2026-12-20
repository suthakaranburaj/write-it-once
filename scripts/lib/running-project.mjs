import { readFileSync } from 'node:fs';
import { connect } from 'node:net';
import path from 'node:path';

const ANSWER_WAIT_MS = 3000;
const PAGE_WAIT_MS = 60_000;
const CONNECT_WAIT_MS = 1000;
// A program can listen on only one of the two, and "localhost" can mean both.
const LOCAL_HOSTS = ['127.0.0.1', '::1'];

/** Gives the addresses of this project from its settings. */
export function readAddresses({ getValue, hasFrontend }) {
  const host = getValue('SERVER_HOST');
  const serverPort = Number(getValue('SERVER_PORT'));
  const clientPort = Number(getValue('CLIENT_PORT'));
  // These two mean "every address of this computer", and nobody can open them.
  const server = `http://${['0.0.0.0', '::'].includes(host) ? '127.0.0.1' : host}:${serverPort}`;
  return {
    serverPort,
    clientPort,
    server,
    health: `${server}/api/v1/health`,
    docs: `${server}/api/v1/docs`,
    website: hasFrontend ? `http://localhost:${clientPort}` : null,
  };
}

/** Asks a server of the kit who it is. Gives null when nothing or something else answers. */
export async function askHealth(address) {
  try {
    const answer = await fetch(address, { signal: AbortSignal.timeout(ANSWER_WAIT_MS) });
    const { data } = await answer.json();
    return typeof data?.project === 'string' ? { project: data.project, isOk: answer.ok } : null;
  } catch {
    return null;
  }
}

/** Says whether a page answers. Next.js builds it at the first visit, and that takes a while. */
export async function isAnswering(address) {
  try {
    await fetch(address, { signal: AbortSignal.timeout(PAGE_WAIT_MS) });
    return true;
  } catch {
    return false;
  }
}

/** Says which side of this project runs already, and which port another program has. */
export async function findRunning({ root, name, hasFrontend }, addresses) {
  const { serverPort, clientPort, health, website } = addresses;
  const [server, frontend] = await Promise.all([askHealth(health), hasFrontend ? findFrontend(root) : null]);
  const isServerOwn = server?.project === name;
  const taken = [];
  if (!isServerOwn && (await isPortUsed(serverPort))) {
    taken.push({ setting: 'SERVER_PORT', port: serverPort, owner: server?.project });
  }
  if (hasFrontend && !frontend && (await isPortUsed(clientPort))) {
    const owner = (await askHealth(`${website}/api/v1/health`))?.project;
    taken.push({ setting: 'CLIENT_PORT', port: clientPort, owner });
  }
  return { isServerOwn, frontend, taken };
}

/** next dev writes its address and its process number into this file, and takes it away when it ends. */
async function findFrontend(root) {
  try {
    const { pid, port, appUrl } = JSON.parse(readFileSync(path.join(root, 'client/.next/dev/lock'), 'utf8'));
    // After a power cut the file is still there.
    return (await isPortUsed(port)) ? { pid, website: appUrl } : null;
  } catch {
    return null;
  }
}

async function isPortUsed(port) {
  const answers = await Promise.all(LOCAL_HOSTS.map((host) => canConnect(port, host)));
  return answers.includes(true);
}

function canConnect(port, host) {
  return new Promise((resolve) => {
    const socket = connect({ port, host, timeout: CONNECT_WAIT_MS });
    const finish = (isUsed) => () => {
      socket.destroy();
      resolve(isUsed);
    };
    socket.once('connect', finish(true)).once('error', finish(false)).once('timeout', finish(false));
  });
}

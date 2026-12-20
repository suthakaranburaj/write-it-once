import { readFileSync } from 'node:fs';
import { connect } from 'node:net';
import path from 'node:path';
import { isProcessAlive } from './end-program.mjs';

const ANSWER_WAIT_MS = 3000;
const PAGE_WAIT_MS = 60_000;
const CONNECT_WAIT_MS = 1000;
const MAX_PORT = 65_535;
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

/** Gives the name of a setting that holds no usable port, or undefined. */
export function findWrongPort({ getValue, hasFrontend }) {
  const isPort = (text) => /^\d+$/.test(text) && Number(text) >= 1 && Number(text) <= MAX_PORT;
  return ['SERVER_PORT', ...(hasFrontend ? ['CLIENT_PORT'] : [])].find((name) => !isPort(getValue(name)));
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
export async function findRunning(project, addresses) {
  const { health, serverPort } = addresses;
  const owner = (await askHealth(health))?.project;
  const isServerOwn = owner === project.name;
  const isTaken = !isServerOwn && (await isPortUsed(serverPort));
  const taken = isTaken ? [{ setting: 'SERVER_PORT', port: serverPort, owner }] : [];
  if (!project.hasFrontend) return { isServerOwn, frontend: null, taken };
  const website = await lookAtWebsite(project, addresses);
  return { isServerOwn, frontend: website.frontend, taken: [...taken, ...website.taken] };
}

async function lookAtWebsite({ root, name }, { website, clientPort }) {
  // A website passes this question on to its server, so the answer says whose website it is.
  const owner = (await askHealth(`${website}/api/v1/health`))?.project;
  const frontend = owner === undefined || owner === name ? await findFrontend(root) : null;
  const isTaken = !frontend && (await isPortUsed(clientPort));
  return { frontend, taken: isTaken ? [{ setting: 'CLIENT_PORT', port: clientPort, owner }] : [] };
}

/** next dev writes its address and its process number into this file, and takes it away when it ends. */
async function findFrontend(root) {
  try {
    const { pid, port, appUrl } = JSON.parse(readFileSync(path.join(root, 'client/.next/dev/lock'), 'utf8'));
    // After a power cut the file is still there.
    return isProcessAlive(pid) && (await isPortUsed(port)) ? { pid, website: appUrl } : null;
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

import { setTimeout as wait } from 'node:timers/promises';
import { parseArgs } from 'node:util';
import { announceBackground, getBackgroundState, startInBackground, stopBackground } from './background.mjs';
import { EXIT_CODES } from './exit-codes.mjs';
import { startFrontend } from './frontend-process.mjs';
import { messages } from './messages.mjs';
import { arePackagesInstalled, runServerScript } from './packages.mjs';
import { createLog, createScreen, shorten } from './program-output.mjs';
import { readProject } from './project.mjs';
import { askHealth, findRunning, findWrongPort, isAnswering, readAddresses } from './running-project.mjs';
import { keepServerRunning } from './server-process.mjs';
import { makeSettingsFile, readSettings } from './settings-file.mjs';

const CHECK_MS = 250;
const READY_WAIT_MS = 120_000;
// --keep-running is internal: --background uses it to start this script a second time.
const OPTIONS = ['background', 'stop', 'seed', 'test-db', 'keep-running'];

/** Runs start.mjs with the given options and returns the exit code. */
export async function runStart(args) {
  const { option, problem } = readOption(args);
  if (problem) return fail(messages.startUsage(problem));
  const project = readProject();
  if (option === 'stop') return stopBackground(project.root);
  makeSettingsFile(project.root);
  const settings = readSettings(project.root);
  const start = { project, settings, addresses: readAddresses({ ...settings, ...project }) };
  if (option === 'keep-running') return keepRunning(start, { isInBackground: true });

  if (!arePackagesInstalled(project.root)) return fail(messages.packagesMissing);
  if (settings.missing.length > 0) return fail(messages.settingsMissing(settings.missing));
  const wrongPort = findWrongPort({ ...settings, ...project });
  if (wrongPort) return fail(messages.wrongPort(wrongPort));
  if (option === 'test-db') return runDatabaseScripts(start, ['database:test']);
  if (option === 'seed') return runDatabaseScripts(start, ['database:update', 'database:seed']);
  return startProject(start, { isInBackground: option === 'background' });
}

function readOption(args) {
  try {
    const { values } = parseArgs({
      args,
      options: Object.fromEntries(OPTIONS.map((name) => [name, { type: 'boolean' }])),
    });
    const [option, ...others] = Object.keys(values);
    return { option, problem: others.length > 0 ? messages.onlyOneOption : null };
  } catch (error) {
    return { problem: error.message };
  }
}

function fail(text) {
  console.error(text);
  return EXIT_CODES.cannotStart;
}

/** Runs server scripts one after another. Only the output of the last one is shown to the user. */
async function runDatabaseScripts({ project, settings }, scripts) {
  let last = '';
  for (const script of scripts) {
    const { isDone, output } = await runServerScript(project.root, script);
    last = shorten(settings.hideValues(output).split('\n'));
    if (!isDone) {
      console.error(`${messages.scriptFailed[script]}\n${last}`);
      return EXIT_CODES.failed;
    }
  }
  if (!scripts.at(-1).endsWith('update')) console.log(last);
  return EXIT_CODES.done;
}

async function startProject(start, { isInBackground }) {
  const { project, addresses } = start;
  const background = getBackgroundState(project.root);
  if (background === 'starting') return say(messages.alreadyStarting(project.name));
  const running = await findRunning(project, addresses);
  if (running.isServerOwn && (running.frontend || !project.hasFrontend)) {
    const website = running.frontend?.website;
    return say(messages.alreadyRunning({ ...addresses, name: project.name, website }));
  }
  const problem = describeProblem(running, start, background);
  if (problem) return fail(problem);

  say(messages.starting(project.name));
  const exitCode = await runDatabaseScripts(start, ['database:update']);
  if (exitCode !== EXIT_CODES.done) return exitCode;
  return isInBackground ? startInBackground(project.root) : keepRunning(start, { isInBackground });
}

/** Says what has to be stopped before this project can start, or returns an empty string. */
function describeProblem({ isServerOwn, frontend, taken }, { project, addresses }, background) {
  if (background && !isServerOwn) return messages.serverDown(project.name);
  if (frontend) {
    const command = process.platform === 'win32' ? `taskkill /PID ${frontend.pid} /F` : `kill ${frontend.pid}`;
    return messages.onlyWebsite({ website: frontend.website, command });
  }
  return isServerOwn ? messages.onlyServer(addresses.serverPort) : taken.map(messages.portTaken).join('\n');
}

function say(text) {
  console.log(text);
  return EXIT_CODES.done;
}

/** Runs server and website until someone stops them. Returns the exit code. */
async function keepRunning({ project, settings, addresses }, { isInBackground }) {
  const { root, name } = project;
  const { hideValues } = settings;
  const screen = createScreen();
  const { promise: ended, resolve: end } = Promise.withResolvers();
  const stop = () => end(EXIT_CODES.done);
  for (const signal of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.once(signal, stop);
  const background = isInBackground ? announceBackground(root, stop) : null;
  let isReady = false;

  const server = keepServerRunning({
    root,
    log: createLog({ root, name: 'server', screen, hideValues }),
    screen,
    onEnd(exitCode) {
      // After too many crashes it waits for a saved change, but with --background nobody would see that before it was
      // ever ready.
      const canWait = exitCode === EXIT_CODES.failed && (isReady || !isInBackground);
      if (!canWait) end(exitCode);
    },
  });
  const frontend = project.hasFrontend
    ? startFrontend({
        root,
        port: addresses.clientPort,
        backendUrl: addresses.server,
        log: createLog({ root, name: 'frontend', screen, hideValues }),
        onEnd() {
          screen.add(messages.websiteEnded);
          end(EXIT_CODES.failed);
        },
      })
    : null;

  const waiting = new AbortController();
  void waitUntilReady(addresses, waiting.signal).then((isAnswering) => {
    isReady = isAnswering;
    const howToStop = isInBackground ? messages.stopWithCommand : messages.stopWithKeys;
    if (isReady) console.log(messages.running({ ...addresses, name, howToStop }));
    else if (!waiting.signal.aborted) screen.add(messages.noAnswer);
    if (isReady) background?.setReady();
    else if (isInBackground) end(EXIT_CODES.failed);
  });

  const exitCode = await ended;
  waiting.abort();
  await Promise.all([server.stop(), frontend?.stop()]);
  screen.flush();
  background?.end();
  return exitCode;
}

async function waitUntilReady({ health, website }, signal) {
  const end = performance.now() + READY_WAIT_MS;
  while (!signal.aborted && performance.now() < end) {
    const isServerReady = (await askHealth(health))?.isOk;
    if (isServerReady && (!website || (await isAnswering(website)))) return !signal.aborted;
    await wait(CHECK_MS);
  }
  return false;
}

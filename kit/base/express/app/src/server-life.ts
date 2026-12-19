import { once } from 'node:events';
import { createServer, type Server } from 'node:http';
import { delay } from 'es-toolkit';
import type { Express } from 'express';
import { CLOSE_DATABASE_WAIT_MS, IDLE_CHECK_MS, STOP_WAIT_MS } from '@/constants/limits';
import { waitForBackgroundWork } from '@/helpers/background';
import { StartError } from '@/helpers/errors';
import { logger } from '@/helpers/logger';
import { messages } from '@/messages';

/** How the process ends. start.mjs starts the server again only after a crash. */
export const EXIT_CODES = { stopped: 0, crashed: 1, cannotStart: 2 } as const;

type ServerOptions = { app: Express; host: string; port: number; closeDatabase: () => Promise<void> };

/** Starts the server, and ends the process cleanly when it is told to stop or when an error happens outside a request. */
export async function startServer({ app, host, port, closeDatabase }: ServerOptions): Promise<void> {
  const server = createServer(app);
  let isStopping = false;
  const stop = (exitCode: number) => {
    if (isStopping) return;
    isStopping = true;
    void endProcess({ server, closeDatabase, exitCode });
  };
  const stopAfterCrash = (error: unknown) => {
    logger.fatal({ err: error }, messages.server.crashed);
    stop(EXIT_CODES.crashed);
  };
  process.on('uncaughtException', stopAfterCrash);
  process.on('unhandledRejection', stopAfterCrash);

  server.listen(port, host);
  await once(server, 'listening').catch((error: unknown) => {
    throw describeStartProblem(error, { host, port });
  });
  stopWhenTold(() => {
    stop(EXIT_CODES.stopped);
  });
  logger.info(messages.server.started(`http://${host}:${port}`));
}

/** Windows ends a process on SIGTERM without asking it, so the program that started this one sends a message instead. */
function stopWhenTold(stop: () => void): void {
  process.once('SIGINT', stop);
  process.once('SIGTERM', stop);
  process.once('disconnect', stop);
  process.on('message', (message: { type?: unknown } | null) => {
    if (message?.type === 'stop') stop();
  });
}

async function endProcess(options: { server: Server; closeDatabase: () => Promise<void>; exitCode: number }) {
  const { server, closeDatabase, exitCode } = options;
  logger.info(messages.server.stopping);
  const end = performance.now() + STOP_WAIT_MS;
  const closed = new Promise((resolve) => server.close(resolve));
  // A browser keeps its connection open after an answer, and the server would wait for it.
  setInterval(() => {
    server.closeIdleConnections();
  }, IDLE_CHECK_MS);
  await Promise.race([closed, delay(STOP_WAIT_MS)]);
  await waitForBackgroundWork(end - performance.now());
  await Promise.race([closeDatabase(), delay(CLOSE_DATABASE_WAIT_MS)]).catch((error: unknown) => {
    logger.error({ err: error }, messages.server.databaseNotClosed);
  });
  process.exit(exitCode);
}

function describeStartProblem(error: unknown, { host, port }: { host: string; port: number }): unknown {
  switch ((error as NodeJS.ErrnoException).code) {
    case 'EADDRINUSE':
      return new StartError(messages.server.portUsed(port));
    case 'EACCES':
      return new StartError(messages.server.portRefused(port));
    case 'EADDRNOTAVAIL':
    case 'ENOTFOUND':
      return new StartError(messages.server.wrongHost(host));
    default:
      return error;
  }
}

import { delay } from 'es-toolkit';
import { logger, runDetached } from '@/helpers/logger';
import { messages } from '@/messages';

const running = new Set<Promise<void>>();

/**
 * Starts work that the visitor doesn't have to wait for, such as a report. A failure is logged with the name.
 * When the server stops, it waits for this work. Start it after a transaction and not inside: it only sees what is saved.
 * @words after, answer, async, job, later
 */
export function runInBackground(name: string, work: () => Promise<void>): void {
  const job = Promise.resolve()
    .then(() => runDetached(work))
    .catch((error: unknown) => {
      logger.error({ err: error, work: name }, messages.server.backgroundFailed);
    })
    .finally(() => running.delete(job));
  running.add(job);
}

/**
 * Waits until all work in the background is done, but no longer than maxMs.
 * @words stop, finish, job
 */
export async function waitForBackgroundWork(maxMs: number): Promise<void> {
  const end = performance.now() + maxMs;
  while (running.size > 0 && performance.now() < end) {
    await Promise.race([Promise.all(running), delay(end - performance.now())]);
  }
}

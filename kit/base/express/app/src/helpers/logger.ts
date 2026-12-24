import { AsyncLocalStorage } from 'node:async_hooks';
import { type DestinationStream, type Logger, pino } from 'pino';
import { maskSensitive } from '@/helpers/safety';

const runningRequest = new AsyncLocalStorage<string>();
const runOutside = AsyncLocalStorage.snapshot();

/**
 * Creates a logger that masks secrets and adds the request id. Tests pass a destination to read the lines.
 * @words log, pino, test
 */
export function createLogger(destination?: DestinationStream): Logger {
  return pino(
    {
      base: undefined,
      timestamp: pino.stdTimeFunctions.isoTime,
      formatters: { level: (label) => ({ level: label }) },
      serializers: { err: (error: unknown) => error },
      mixin: () => {
        const requestId = runningRequest.getStore();
        return requestId ? { request_id: requestId } : {};
      },
      hooks: {
        logMethod([first, ...others], method) {
          const error: unknown = first;
          const words = error instanceof Error && others.length === 0 ? [error.message] : others;
          const start = error instanceof Error ? { err: error } : first;
          method.apply(this, [start, ...words].map(maskSensitive) as Parameters<typeof method>);
        },
      },
    },
    destination,
  );
}

/**
 * Writes structured log lines as JSON. Use it instead of console.log.
 * @words log, print, console, debug
 */
// Synchronous, because buffered lines would be lost when the process crashes, and they hold the reason.
export const logger = createLogger(pino.destination({ dest: 1, sync: true }));

/**
 * Runs work so that every log line inside it carries the request id.
 * @words log, trace, context
 */
export function runWithRequestId<T>(requestId: string, work: () => T): T {
  return runningRequest.run(requestId, work);
}

/**
 * Runs work that outlives its request. It keeps the request id but leaves the current transaction, which may be over
 * before the work is done.
 * @words background, context, transaction
 */
export function runDetached<T>(work: () => T): T {
  const requestId = runningRequest.getStore();
  return runOutside(() => (requestId === undefined ? work() : runWithRequestId(requestId, work)));
}

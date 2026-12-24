import { AsyncLocalStorage } from 'node:async_hooks';
import { type DestinationStream, type Logger, pino } from 'pino';
import { maskSensitive } from '@/helpers/safety';

const runningRequest = new AsyncLocalStorage<string>();
const runOutside = AsyncLocalStorage.snapshot();

/**
 * Makes a logger that hides secrets and adds the request id. Tests use it to read the lines.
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
 * Writes lines into the log, as JSON. Use it instead of console.log.
 * @words log, print, console, debug
 */
// Each line is written at once. In the background, the reason of a crash could get lost when the process ends.
export const logger = createLogger(pino.destination({ dest: 1, sync: true }));

/**
 * Runs work so that every log line inside it gets the id of the request.
 * @words log, trace, context
 */
export function runWithRequestId<T>(requestId: string, work: () => T): T {
  return runningRequest.run(requestId, work);
}

/**
 * Runs work that lives longer than its request. It keeps the id of the request, but it is not part of a transaction that
 * is running, because that one may be over before the work is done.
 * @words background, context, transaction
 */
export function runDetached<T>(work: () => T): T {
  const requestId = runningRequest.getStore();
  return runOutside(() => (requestId === undefined ? work() : runWithRequestId(requestId, work)));
}

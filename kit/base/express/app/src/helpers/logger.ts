import { AsyncLocalStorage } from 'node:async_hooks';
import { type DestinationStream, type Logger, pino } from 'pino';
import { maskSensitive } from '@/helpers/safety';

const runningRequest = new AsyncLocalStorage<string>();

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
          const start = error instanceof Error ? [{ err: error }, error.message] : [first];
          method.apply(this, [...start, ...others].map(maskSensitive) as Parameters<typeof method>);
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
export const logger = createLogger();

/**
 * Runs work so that every log line inside it gets the id of the request.
 * @words log, trace, context
 */
export function runWithRequestId<T>(requestId: string, work: () => T): T {
  return runningRequest.run(requestId, work);
}

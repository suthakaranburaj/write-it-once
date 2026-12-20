// expect: @typescript-eslint/no-floating-promises
import { setTimeout as wait } from 'node:timers/promises';

export function startWaiting(): void {
  wait(10);
}

import { afterEach, expect, it, vi } from 'vitest';
import { runInBackground, waitForBackgroundWork } from '@/helpers/background';
import { logger } from '@/helpers/logger';

const logError = vi.spyOn(logger, 'error').mockImplementation(() => undefined);

afterEach(() => {
  logError.mockClear();
});

it('logs a failure with its name and does not throw', async () => {
  const failing = [
    () => Promise.reject(new Error('late')),
    () => {
      throw new Error('at once');
    },
  ];
  for (const work of failing) runInBackground('send report', work);
  await waitForBackgroundWork(1000);
  expect(logError).toHaveBeenCalledTimes(2);
  expect(logError).toHaveBeenCalledWith({ err: new Error('late'), work: 'send report' }, expect.any(String));
});

it('waits for running work, including work that it starts', async () => {
  const done: string[] = [];
  runInBackground('first', async () => {
    await new Promise((resolve) => setTimeout(resolve, 20));
    done.push('first');
    runInBackground('second', async () => {
      await new Promise((resolve) => setTimeout(resolve, 20));
      done.push('second');
    });
  });
  await waitForBackgroundWork(1000);
  expect(done).toEqual(['first', 'second']);
});

it('waits no longer than it is told', async () => {
  let finish: () => void = () => undefined;
  runInBackground('endless', () => new Promise((resolve) => (finish = resolve)));
  const start = performance.now();
  await waitForBackgroundWork(50);
  expect(performance.now() - start).toBeLessThan(500);
  finish();
});

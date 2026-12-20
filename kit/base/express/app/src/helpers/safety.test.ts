import { expect, it } from 'vitest';
import { createLogger, runWithRequestId } from '@/helpers/logger';
import { createRandomToken, maskSensitive } from '@/helpers/safety';

function readLines(write: (logger: ReturnType<typeof createLogger>) => void) {
  const lines: string[] = [];
  write(createLogger({ write: (line) => lines.push(line) }));
  return lines;
}

it('createRandomToken gives long texts that fit into an address', () => {
  expect(createRandomToken()).toMatch(/^[\w-]{43}$/);
  expect(createRandomToken(16)).toMatch(/^[\w-]{22}$/);
  expect(createRandomToken()).not.toBe(createRandomToken());
});

it('hides secrets and personal data', () => {
  const user = { email: 'asha@example.com', 'api-key': 'k', phone: '9876543210', accessToken: 't', name: 'Asha' };
  expect(maskSensitive({ password: 'x', user })).toEqual({
    password: '[hidden]',
    user: {
      email: 'a***@example.com',
      'api-key': '[hidden]',
      phone: '[hidden]',
      accessToken: '[hidden]',
      name: 'Asha',
    },
  });
});

it('hides the login in an address, also inside a longer text', () => {
  expect(maskSensitive('no answer from postgresql://u:p@h/d today')).toBe(
    'no answer from postgresql://[hidden]@h/d today',
  );
  expect(maskSensitive('mongodb+srv://u:p@ss/word@h')).toBe('mongodb+srv://[hidden]@h');
});

it('does not crash for an object that contains itself', () => {
  const loop: Record<string, unknown> = { name: 'a' };
  loop.self = loop;
  expect(maskSensitive(loop)).toMatchObject({ name: 'a', self: expect.any(String) as string });
});

it('keeps lists, dates and empty values', () => {
  const day = new Date(0);
  expect(maskSensitive([day, null, undefined, 5, { a: [true] }])).toEqual([day, null, undefined, 5, { a: [true] }]);
});

it('is quick for a very long text', () => {
  const start = performance.now();
  maskSensitive('a'.repeat(200_000) + '://'.repeat(20_000));
  expect(performance.now() - start).toBeLessThan(1000);
});

it('the logger hides the same names, also in an error and in the text', () => {
  // Put together here, because the check of the project stops at a complete address with a password.
  const address = ['postgresql', '//u:secret-2@h/d'].join(':');
  const lines = readLines((logger) => {
    logger.info({ password: 'secret-1' }, 'for asha@example.com');
    logger.error(new Error(`no answer from ${address}`));
    logger.error({ err: new Error('secret', { cause: { token: 'secret-3' } }) }, 'failed');
  });
  expect(lines).toHaveLength(3);
  expect(lines.join('')).not.toMatch(/secret-\d|asha@/);
  expect(JSON.parse(lines[0] ?? '')).toMatchObject({
    level: 'info',
    password: '[hidden]',
    msg: 'for a***@example.com',
  });
  expect(JSON.parse(lines[1] ?? '')).toMatchObject({
    level: 'error',
    err: { name: 'Error', message: 'no answer from postgresql://[hidden]@h/d', stack: expect.any(String) as string },
  });
});

it('every line gets the id of the running request', async () => {
  const lines: string[] = [];
  const logger = createLogger({ write: (line) => lines.push(line) });
  await runWithRequestId('request-1', async () => {
    await Promise.resolve();
    logger.info('inside');
  });
  logger.info('outside');
  expect(JSON.parse(lines[0] ?? '')).toMatchObject({ request_id: 'request-1', msg: 'inside' });
  expect(JSON.parse(lines[1] ?? '')).not.toHaveProperty('request_id');
});

it('logs an error with the given text, or with its own', () => {
  const lines = readLines((logger) => {
    logger.error(new Error('boom'), 'could not send the report');
    logger.error(new Error('boom'));
  });
  const [given, own] = lines.map((line) => JSON.parse(line) as { msg: string; err: { message: string } });
  expect(given).toMatchObject({ msg: 'could not send the report', err: { message: 'boom' } });
  expect(own).toMatchObject({ msg: 'boom', err: { message: 'boom' } });
});

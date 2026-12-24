import { readFileSync } from 'node:fs';
import { Router } from 'express';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { pingDatabase } from '@/database/connection';
import { logger } from '@/helpers/logger';
import { messages } from '@/messages';
import { createTestApp } from '@tests/support/create-test-app';
import { expectError } from '@tests/support/expect-error';

const lines = vi.hoisted(() => [] as string[]);
vi.mock(import('@/helpers/logger'), async (load) => {
  const original = await load();
  return { ...original, logger: original.createLogger({ write: (line) => lines.push(line) }) };
});
vi.mock(import('@/database/connection'), async (load) => ({ ...(await load()), pingDatabase: vi.fn() }));

const router = Router();
router.get('/crash', () => {
  throw new Error('password=abc at C:\\secret');
});
router.get('/other-service', () => {
  throw Object.assign(new Error('wrong key'), { status: 401, type: 'invalid_request_error' });
});
router.get('/late-crash', async (_request, response) => {
  response.write('first half');
  await Promise.reject(new Error('too late'));
});
router.post('/echo', (request, response) => {
  response.json({ data: request.body as unknown });
});
const features = [{ path: '/test' as const, router }];
const app = createTestApp({ features });

beforeEach(() => {
  lines.length = 0;
  vi.mocked(pingDatabase).mockResolvedValue(true);
});

it('returns 404 in the standard response format for an unknown path', async () => {
  for (const path of ['/nothing', '/test/nothing']) {
    expectError(await app.get(path), { statusCode: 404, message: messages.common.unknownPath });
  }
});

it('returns 400 for broken JSON', async () => {
  const answer = await app.post('/test/echo').type('json').send('{"a":');
  expectError(answer, { statusCode: 400, message: messages.common.brokenJson });
});

it('returns 400 for a URL with a malformed % sequence', async () => {
  const withId = Router().get('/:id', (_request, response) => {
    response.json({});
  });
  const answer = await createTestApp({ features: [{ path: '/test', router: withId }] }).get('/test/%E0%A4%A');
  expectError(answer, { statusCode: 400 });
});

it('returns 413 for a body over 100 KB, and accepts one just below', async () => {
  const send = (length: number) => app.post('/test/echo').send({ text: 'x'.repeat(length) });
  expectError(await send(100 * 1024), { statusCode: 413, message: messages.common.tooLarge });
  expect((await send(100 * 1024 - 20)).status).toBe(200);
});

describe('a bug in a request', () => {
  it('returns 500 without details, logs the error, and still handles the next request', async () => {
    const answer = await app.get('/test/crash');
    expectError(answer, { statusCode: 500, message: messages.common.unexpected });
    const { request_id: requestId, ...shown } = answer.body as { request_id: string };
    expect(JSON.stringify(shown)).not.toMatch(/abc|secret|stack/i);
    expect((await app.get('/health')).status).toBe(200);
    logger.level = 'info';
    await app.get('/test/crash');
    expect(lines.some((line) => line.includes('password=abc') && line.includes('"level":"error"'))).toBe(true);
    expect(requestId).not.toBe('');
  });

  it('returns 500 for an error from another service, even though it has a status', async () => {
    expectError(await app.get('/test/other-service'), { statusCode: 500, message: messages.common.unexpected });
    expect(lines.join('')).toContain('wrong key');
  });

  it('ends a response that was already half sent', async () => {
    await expect(app.get('/test/late-crash')).rejects.toThrow(/aborted|hang up/);
    expect((await app.get('/health')).status).toBe(200);
  });
});

it('returns 429 above the limit, and a faked IP address does not help', async () => {
  const limited = createTestApp({ requestsPerMinute: 2 });
  for (const fake of ['1.1.1.1', '2.2.2.2']) {
    expect((await limited.get('/health').set('x-forwarded-for', fake)).status).toBe(200);
  }
  const answer = await limited.get('/health').set('x-forwarded-for', '3.3.3.3');
  expectError(answer, { statusCode: 429, message: messages.common.tooManyRequests });
});

it('responds only to allowed origins', async () => {
  const ask = (origin: string) => app.get('/health').set('origin', origin);
  expect((await ask('http://localhost:3000')).headers['access-control-allow-origin']).toBe('http://localhost:3000');
  expect((await ask('http://evil.example')).headers).not.toHaveProperty('access-control-allow-origin');
});

it('sends security headers and no x-powered-by', async () => {
  const { headers } = await app.get('/health');
  expect(headers).toMatchObject({ 'x-content-type-options': 'nosniff', 'x-frame-options': 'SAMEORIGIN' });
  expect(headers).toHaveProperty('content-security-policy');
  expect(headers).not.toHaveProperty('x-powered-by');
});

it('uses the same request id in the response and the log, and keeps query values out of the log', async () => {
  logger.level = 'info';
  const answer = await app.get('/health?search=my-private-text');
  await vi.waitFor(() => {
    expect(lines).toHaveLength(1);
  });
  expect(JSON.parse(lines[0] ?? '')).toMatchObject({
    method: 'GET',
    path: '/api/v1/health',
    status: 200,
    duration_ms: expect.any(Number) as number,
    request_id: (answer.body as { request_id: string }).request_id,
  });
  expect(lines.join('')).not.toContain('my-private-text');
});

it('the health check names the project and reports when the database is down', async () => {
  const { name } = JSON.parse(readFileSync('../kit.config.json', 'utf8')) as { name: string };
  const healthy = await app.get('/health');
  expect(healthy.status).toBe(200);
  expect(healthy.body).toMatchObject({ success: true, data: { status: 'ok', project: name, database: 'ok' } });

  vi.mocked(pingDatabase).mockResolvedValue(false);
  const down = await app.get('/health');
  expect(down.status).toBe(503);
  expect(down.body).toMatchObject({ success: false, data: { status: 'down', project: name, database: 'down' } });
});

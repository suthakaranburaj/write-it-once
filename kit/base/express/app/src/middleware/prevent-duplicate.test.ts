import { once } from 'node:events';
import { Router } from 'express';
import type { Response } from 'supertest';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { requestKeys } from '@/database/request-keys';
import { sendCreated, sendSuccess } from '@/helpers/answers';
import { messages } from '@/messages';
import { notesService } from '@/modules/notes/notes.service';
import { createTestApp } from '@tests/support/create-test-app';
import { createTestNote } from '@tests/support/create-test-note';
import { expectError } from '@tests/support/expect-error';

const HOUR_MS = 3_600_000;
const milk = { title: 'Buy milk' };
const app = createTestApp();
const send = (key: string, note: object) => app.post('/notes').set('idempotency-key', key).send(note);
const readId = (answer: Response) => (answer.body as { data: { id: string } }).data.id;

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

it('creates one note from two simultaneous requests, and both receive it', async () => {
  const [first, second] = await Promise.all([send('key-1', milk), send('key-1', milk)]);
  expect([first.status, second.status]).toEqual([201, 201]);
  expect(readId(first)).toBe(readId(second));
  expect(await notesService.count()).toBe(1);
});

it('replays the first response later, with a header and a new request_id', async () => {
  const first = await send('key-1', milk);
  const second = await send('key-1', milk);
  expect(first.headers).not.toHaveProperty('idempotent-replayed');
  expect(second.headers).toHaveProperty('idempotent-replayed', 'true');
  expect(second.status).toBe(201);
  const { request_id: firstId, ...answer } = first.body as { request_id: string };
  const { request_id: secondId, ...repeated } = second.body as { request_id: string };
  expect(repeated).toEqual(answer);
  expect(secondId).not.toBe(firstId);
});

it('also stores the responses of PATCH and DELETE', async () => {
  const { id } = await createTestNote();
  for (const method of ['patch', 'delete'] as const) {
    const repeat = () => app[method](`/notes/${id}`).set('idempotency-key', `key-${method}`).send({ body: 'x' });
    const first = await repeat();
    expect(first.status).toBe(200);
    expect((await repeat()).headers).toHaveProperty('idempotent-replayed');
  }
});

it('does nothing without the header, or for GET', async () => {
  await app.post('/notes').send(milk);
  expect((await app.post('/notes').send(milk)).status).toBe(409);
  for (const total of [1, 2]) {
    const answer = await app.get('/notes').set('idempotency-key', 'key-1');
    expect((answer.body as { data: unknown[] }).data).toHaveLength(total);
    await createTestNote();
  }
});

it('rejects the same key with different data', async () => {
  await send('key-1', milk);
  const conflict = { statusCode: 409, message: messages.common.otherData };
  expectError(await send('key-1', { title: 'Buy bread' }), conflict);
  expectError(await app.delete('/notes/abc').set('idempotency-key', 'key-1'), conflict);
  expect(await notesService.count()).toBe(1);
});

it('lets a corrected request reuse the key after a 422', async () => {
  expectError(await send('key-1', { title: '' }), { statusCode: 422 });
  expect((await send('key-1', milk)).status).toBe(201);
});

it('treats a key older than 24 hours as new', async () => {
  await send('key-1', milk);
  const moveClock = (ms: number) => vi.useFakeTimers({ toFake: ['Date'], now: Date.now() + ms });
  moveClock(23 * HOUR_MS);
  expectError(await send('key-1', { title: 'Buy bread' }), { statusCode: 409 });
  moveClock(2 * HOUR_MS);
  expect((await send('key-1', { title: 'Buy bread' })).status).toBe(201);
});

it('deletes old keys', async () => {
  const now = new Date();
  const requestHash = 'a'.repeat(64);
  await requestKeys.reserve({ key: 'old', requestHash, expiresAt: now });
  await requestKeys.reserve({ key: 'new', requestHash, expiresAt: new Date(now.getTime() + HOUR_MS) });
  expect(await requestKeys.deleteExpired(now)).toBe(1);
  expect(await requestKeys.reserve({ key: 'new', requestHash, expiresAt: now })).toEqual({ requestHash, answer: null });
});

it('returns 409 with stillSaving when the first request has no response after 5 seconds', async () => {
  const events = new EventTarget();
  const started = once(events, 'started');
  const router = Router().post('/', async (_request, response) => {
    events.dispatchEvent(new Event('started'));
    await once(events, 'finish');
    sendSuccess(response, { data: 'slow', message: 'ok' });
  });
  const slowApp = createTestApp({ features: [{ path: '/slow', router }] });
  const sendSlow = () => slowApp.post('/slow').set('idempotency-key', 'key-1');
  const first = sendSlow().then((answer) => answer);
  await started;
  expectError(await sendSlow(), { statusCode: 409, message: messages.common.stillSaving });
  events.dispatchEvent(new Event('finish'));
  expect((await first).body).toMatchObject({ data: 'slow' });
  expect((await sendSlow()).body).toMatchObject({ data: 'slow' });
});

it('still responds when the response cannot be stored, and never runs the request again', async () => {
  vi.spyOn(requestKeys, 'saveAnswer').mockRejectedValue(new Error('no connection'));
  expect((await send('key-1', milk)).status).toBe(201);
  expectError(await send('key-1', milk), { statusCode: 409, message: messages.common.stillSaving });
});

it('rejects a key over 100 characters with 400', async () => {
  expect((await send('k'.repeat(100), milk)).status).toBe(201);
  expectError(await send('k'.repeat(101), milk), { statusCode: 400, message: messages.common.wrongRequestKey });
});

describe('a bug in a request with a key does not stop the server', () => {
  const router = Router()
    .post('/twice', (_request, response) => {
      sendCreated(response, { data: 'first', message: 'ok' });
      sendSuccess(response, { data: 'second', message: 'ok' });
    })
    .post('/throws', async (_request, response) => {
      sendCreated(response, { data: 'first', message: 'ok' });
      await Promise.reject(new Error('after the answer'));
    })
    .post('/no-json', (_request, response) => {
      sendCreated(response, { data: 1n, message: 'ok' });
    });
  const buggyApp = createTestApp({ features: [{ path: '/bugs', router }] });
  const sendBug = (path: string) => buggyApp.post(`/bugs${path}`).set('idempotency-key', 'key-1');

  it.each(['/twice', '/throws'])('%s: the first answer counts, and a repeated request gets it again', async (path) => {
    for (const isRepeated of [false, true]) {
      const answer = await sendBug(path);
      expect(answer.status).toBe(201);
      expect(answer.body).toMatchObject({ data: 'first', status_code: 201 });
      expect('idempotent-replayed' in answer.headers).toBe(isRepeated);
    }
  });

  it('returns 500 for data that JSON cannot represent, as it does without a key', async () => {
    for (let count = 0; count < 2; count += 1) {
      expectError(await sendBug('/no-json'), { statusCode: 500, message: messages.common.unexpected });
    }
  });
});

import { afterEach, expect, it } from 'vitest';
import { z } from 'zod';
import { fetchJson, OutsideServiceError } from '@/helpers/fetch-json';
import { mockService } from '@tests/support/mock-service';

const schema = z.object({ name: z.string() });
const services: { stop(): Promise<void> }[] = [];

async function startService(...answer: Parameters<typeof mockService>) {
  const service = await mockService(...answer);
  services.push(service);
  return service;
}

afterEach(async () => {
  await Promise.all(services.splice(0).map((service) => service.stop()));
});

it('returns the validated response, and sends method, headers and body', async () => {
  const service = await startService({ body: { name: 'Asha', secret: 1 } });
  expect(await fetchJson(`${service.url}/users?page=1`, { schema })).toEqual({ name: 'Asha' });
  await fetchJson(new URL('/users', service.url), { schema, method: 'POST', body: { a_b: 1 } });
  expect(service.calls).toEqual([
    { method: 'GET', path: '/users?page=1', body: null },
    { method: 'POST', path: '/users', body: { a_b: 1 } },
  ]);
});

it.each([
  ['slow answer', 'timeout', { body: { name: 'a' }, delayMs: 2000 }],
  ['status 503', 'status', { status: 503, body: { name: 'a' } }],
  ['HTML instead of JSON', 'not_json', { text: '<html></html>' }],
  ['wrong shape', 'wrong_shape', { body: { name: 5 } }],
  ['redirect', 'redirect', { status: 302, headers: { location: 'http://127.0.0.1:1/' } }],
])('throws an OutsideServiceError for a %s', async (_, reason, answer) => {
  const { url } = await startService(answer);
  const error = await readError(`${url}/users?key=private-key`);
  expect(error.reason).toBe(reason);
  expect(error.message).toContain(`${url}/users`);
  expect(String(error)).not.toContain('private-key');
});

it('throws an OutsideServiceError when nothing is listening', async () => {
  const service = await mockService({});
  await service.stop();
  const error = await readError(`${service.url}/users?key=private-key`);
  expect(error.reason).toBe('network');
  expect(String(error)).not.toContain('private-key');
});

it('follows a redirect only with shouldFollowRedirects', async () => {
  const target = await startService({ body: { name: 'Asha' } });
  const { url } = await startService({ status: 302, headers: { location: target.url } });
  expect(await fetchJson(url, { schema, shouldFollowRedirects: true })).toEqual({ name: 'Asha' });
});

async function readError(url: string) {
  const error: unknown = await fetchJson(url, { schema, timeoutMs: 300 }).catch((problem: unknown) => problem);
  expect(error).toBeInstanceOf(OutsideServiceError);
  return error as OutsideServiceError;
}

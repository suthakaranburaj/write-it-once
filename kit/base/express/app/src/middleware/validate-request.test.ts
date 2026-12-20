import { Router } from 'express';
import { expect, it } from 'vitest';
import { z } from 'zod';
import { HTTP_STATUS } from '@/constants/http-status';
import { sendSuccess } from '@/helpers/answers';
import { newId } from '@/helpers/ids';
import { emailSchema, idSchema } from '@/helpers/input';
import { messages } from '@/messages';
import { validateRequest } from '@/middleware/validate-request';
import { createTestApp } from '@tests/support/create-test-app';
import { expectError } from '@tests/support/expect-error';

let received: unknown;

const body = z.object({
  title: z.string().trim().min(1).max(5),
  isPinned: z.boolean().optional(),
  email: emailSchema.optional(),
  size: z.number().positive().max(10).optional(),
  address: z.object({ line1: z.string() }).optional(),
  items: z.array(z.object({ dueDate: z.string() })).optional(),
});
const router = Router();
router.post(
  '/',
  validateRequest({ body, query: z.object({ isDone: z.stringbool().optional() }) }, (input, response) => {
    received = input;
    sendSuccess(response, { data: null, message: 'ok', statusCode: HTTP_STATUS.ok });
  }),
);
router.get(
  '/:id',
  validateRequest({ params: z.object({ id: idSchema }) }, (input, response) => {
    sendSuccess(response, { data: input.params, message: 'ok' });
  }),
);
const app = createTestApp({ features: [{ path: '/things', router }] });
const send = (data: object | string, query = '') => app.post(`/things${query}`).send(data);

async function readErrors(data: object) {
  const answer = await send(data);
  expectError(answer, { statusCode: 422, message: messages.common.wrongInput });
  return (answer.body as { errors: unknown[] }).errors;
}

it('gives the controller checked camelCase input', async () => {
  expect((await send({ title: ' Milk ', is_pinned: true, email: ' A@B.in ' }, '?is_done=true')).status).toBe(200);
  expect(received).toEqual({ body: { title: 'Milk', isPinned: true, email: 'a@b.in' }, query: { isDone: true } });
});

it('gives 422 with snake_case field names for wrong input', async () => {
  expect(await readErrors({ title: 'a', address: {}, items: [{ due_date: 5 }] })).toEqual([
    { field: 'address.line1', message: messages.validation.required },
    { field: 'items.0.due_date', message: messages.validation.wrongType.string },
  ]);
});

it.each([
  [{}, 'title', messages.validation.required],
  [{ title: '   ' }, 'title', messages.validation.required],
  [{ title: '123456' }, 'title', messages.validation.tooLong(5)],
  [{ title: 'a', is_pinned: 'yes' }, 'is_pinned', messages.validation.wrongType.boolean],
  [{ title: 'a', email: 'nobody' }, 'email', messages.validation.wrongFormat],
  [{ title: 'a', size: 0 }, 'size', messages.validation.moreThan(0)],
  [{ title: 'a', size: 11 }, 'size', messages.validation.atMost(10)],
  [{ title: 'a\u0000b' }, 'title', messages.validation.wrongCharacter],
  [[], 'body', messages.validation.wrongType.object],
])('answers %j with one clear text', async (data, field, message) => {
  expect(await readErrors(data)).toEqual([{ field, message }]);
});

it('names wrong fields of the body and of the query together', async () => {
  const answer = await send({}, '?is_done=maybe');
  expectError(answer, { statusCode: 422, field: 'title' });
  expectError(answer, { statusCode: 422, field: 'is_done' });
});

it('treats a request without a body like an empty one', async () => {
  expectError(await app.post('/things'), { statusCode: 422, field: 'title' });
});

it('gives 400 for an id that is not a UUID v7', async () => {
  for (const id of ['abc', '9b2f1c1e-6f0a-4d2b-9a53-0c7c1f6b2e11']) {
    expectError(await app.get(`/things/${id}`), { statusCode: 400, field: 'id', message: messages.common.wrongId });
  }
  const id = newId();
  expect((await app.get(`/things/${id.toUpperCase()}`)).body).toMatchObject({ data: { id } });
});

it('drops fields that the schema does not name', async () => {
  await send({ title: 'a', is_admin: true });
  expect(received).toEqual({ body: { title: 'a' }, query: {} });
});

it('refuses an operator object in place of a text', async () => {
  expectError(await send({ title: { $ne: null } }), { statusCode: 422, field: 'title' });
});

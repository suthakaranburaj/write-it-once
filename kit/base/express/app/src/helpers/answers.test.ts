import express, { type Response } from 'express';
import request from 'supertest';
import { expect, it } from 'vitest';
import { sendCreated, sendFailure, sendFile, sendList, sendSuccess, toPublic } from '@/helpers/answers';
import { AppError } from '@/helpers/errors';

function getAnswer(send: (response: Response) => void) {
  const app = express();
  app.use((incoming, _response, next) => {
    incoming.id = 'request-1';
    next();
  });
  app.get('/', (_request, response) => {
    send(response);
  });
  return request(app).get('/');
}

it('sends data in the standard format, with snake_case names', async () => {
  const answer = await getAnswer((response) => {
    sendSuccess(response, { data: { isPinned: true }, message: 'Loaded.' });
  });
  expect(answer.status).toBe(200);
  expect(answer.body).toEqual({
    success: true,
    status_code: 200,
    message: 'Loaded.',
    data: { is_pinned: true },
    errors: [],
    request_id: 'request-1',
  });
});

it('sendCreated responds with 201, and missing data is null', async () => {
  const answer = await getAnswer((response) => {
    sendCreated(response, { data: undefined, message: 'Saved.' });
  });
  expect(answer.status).toBe(201);
  expect(answer.body).toMatchObject({ status_code: 201, data: null });
});

it('sendList returns an empty list as []', async () => {
  const answer = await getAnswer((response) => {
    sendList(response, { items: [], message: 'Loaded.', limit: 20, nextCursor: null });
  });
  expect(answer.body).toMatchObject({ data: [], meta: { limit: 20, next_cursor: null }, errors: [] });
});

it('sendFailure names the invalid fields in snake_case', async () => {
  const answer = await getAnswer((response) => {
    sendFailure(response, new AppError(422, 'Wrong.', [{ field: 'items.0.dueDate', message: 'Missing.' }]));
  });
  expect(answer.status).toBe(422);
  expect(answer.body).toEqual({
    success: false,
    status_code: 422,
    message: 'Wrong.',
    data: null,
    errors: [{ field: 'items.0.due_date', message: 'Missing.' }],
    request_id: 'request-1',
  });
});

it('sendFile sets the file name safely', async () => {
  const answer = await getAnswer((response) => {
    sendFile(response, { content: 'a,b', fileName: 'a"\r\nb.csv', contentType: 'text/csv' });
  });
  expect(answer.headers['content-disposition']).toBe('attachment; filename=a-b.csv');
  expect(answer.headers['content-type']).toBe('text/csv; charset=utf-8');
  expect(answer.text).toBe('a,b');
});

it('sendFile keeps a file name in another language', async () => {
  const answer = await getAnswer((response) => {
    sendFile(response, { content: Buffer.from('x'), fileName: 'குறிப்பு.csv', contentType: 'text/csv' });
  });
  expect(answer.headers['content-disposition']).toContain(`filename*=UTF-8''${encodeURIComponent('குறிப்பு.csv')}`);
});

it('toPublic sends only the listed fields, and null for an empty one', () => {
  expect(toPublic({ id: '1', title: undefined, secret: 'x' }, ['id', 'title'])).toEqual({ id: '1', title: null });
});

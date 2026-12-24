import { expect, it } from 'vitest';
import { ApiError, getErrorMessage, getFieldErrors } from '@/helpers/api-error';
import { messages } from '@/messages/messages';

const errors = [
  { field: 'title', message: 'This is required.' },
  { field: 'title', message: 'This is too long.' },
  { field: 'address.line1', message: 'This is too short.' },
];

it('getFieldErrors returns the first message for each field', () => {
  const error = new ApiError('Please check the marked fields.', { statusCode: 422, errors });
  expect(getFieldErrors(error)).toEqual({ title: 'This is required.', 'address.line1': 'This is too short.' });
  for (const other of [new Error('title'), null, 'title']) expect(getFieldErrors(other)).toEqual({});
});

it("getErrorMessage shows the server's message, and never that of a bug", () => {
  expect(getErrorMessage(new ApiError('This note does not exist.', { statusCode: 404 }))).toBe(
    'This note does not exist.',
  );
  for (const bug of [new TypeError("Cannot read properties of undefined (reading 'x')"), 'text', null]) {
    expect(getErrorMessage(bug)).toBe(messages.common.unexpected);
  }
});

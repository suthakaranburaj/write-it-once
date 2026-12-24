import type { Response } from 'supertest';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { messages } from '@/messages';
import { notesService } from '@/modules/notes/notes.service';
import cases from '@tests/cases/notes-paths.json';
import { createTestApp } from '@tests/support/create-test-app';
import { createTestNote } from '@tests/support/create-test-note';
import { expectError } from '@tests/support/expect-error';
import { expectSaved } from '@tests/support/expect-saved';

type Note = { id: string; title: string; body: string | null; is_pinned: boolean; created_at: string };

const app = createTestApp();
const readNote = (answer: Response) => (answer.body as { data: Note }).data;
const readTitles = (answer: Response) => (answer.body as { data: Note[] }).data.map(({ title }) => title);

afterEach(() => {
  vi.restoreAllMocks();
});

it.each(cases)('$name', async ({ method, path, body, status, fields }) => {
  const answer = await app[method as 'get'](`/notes${path}`).send(body);
  if (!fields) {
    expect(answer.status).toBe(status);
    expect(answer.body).toMatchObject({ success: true, data: body });
    return;
  }
  expectError(answer, { statusCode: status, message: status === 404 ? messages.notes.notFound : undefined });
  expect((answer.body as { errors: { field: string }[] }).errors.map(({ field }) => field)).toEqual(fields);
});

describe('saving', () => {
  it('returns exactly the listed fields, and the same ones when loading', async () => {
    const saved = await app.post('/notes').send({ title: ' Buy milk ', is_pinned: true, is_admin: true });
    const note = readNote(saved);
    expect(Object.keys(note).sort()).toEqual(['body', 'created_at', 'id', 'is_pinned', 'title', 'updated_at']);
    expect(note).toMatchObject({ title: 'Buy milk', body: null, is_pinned: true });
    expect(new Date(note.created_at).toISOString()).toBe(note.created_at);
    expect(readNote(await app.get(`/notes/${note.id}`))).toEqual(note);
  });

  it('returns 409 for a title that already exists, on create and on update', async () => {
    await createTestNote({ title: 'Buy milk' });
    const { id } = await createTestNote({ title: 'Buy bread' });
    const conflict = { statusCode: 409, message: messages.notes.alreadyExists };
    expectError(await app.post('/notes').send({ title: 'Buy milk' }), conflict);
    expectError(await app.patch(`/notes/${id}`).send({ title: 'Buy milk' }), conflict);
    await expectSaved(id, { title: 'Buy bread' });
  });

  it('keeps Tamil, Hindi and emoji as they are', async () => {
    const title = 'தமிழ் 👨‍👩‍👧‍👦 हिन्दी';
    const note = readNote(await app.post('/notes').send({ title }));
    expect(note.title).toBe(title);
    await expectSaved(note.id, { title });
  });

  it('accepts a title of 200 characters and rejects a longer one', async () => {
    expect((await app.post('/notes').send({ title: 'x'.repeat(200) })).status).toBe(201);
    expectError(await app.post('/notes').send({ title: 'x'.repeat(201) }), { statusCode: 422, field: 'title' });
  });
});

describe('changing and deleting', () => {
  it('changes only what was sent, and null clears the text', async () => {
    const { id } = await createTestNote({ title: 'Buy milk', body: '2 litres', isPinned: true });
    const answer = await app.patch(`/notes/${id}`).send({ body: null });
    expect(answer.status).toBe(200);
    expect(readNote(answer)).toMatchObject({ title: 'Buy milk', body: null, is_pinned: true });
    await expectSaved(id, { title: 'Buy milk', body: null, isPinned: true });
  });

  it('deletes a note', async () => {
    const { id } = await createTestNote();
    const answer = await app.delete(`/notes/${id}`);
    expect(answer.status).toBe(200);
    expect(answer.body).toMatchObject({ success: true, data: null, message: messages.notes.deleted });
    expectError(await app.get(`/notes/${id}`), { statusCode: 404, message: messages.notes.notFound });
  });
});

describe('the list', () => {
  it('is [] with next_cursor null when there is nothing', async () => {
    const answer = await app.get('/notes');
    expect(answer.status).toBe(200);
    expect(answer.body).toMatchObject({ data: [], meta: { limit: 20, next_cursor: null } });
  });

  it('lists the newest first, and links to the next page', async () => {
    for (const day of [1, 2, 3]) await createTestNote({ title: `${day}`, createdAt: new Date(`2026-01-0${day}`) });
    const first = await app.get('/notes?limit=2');
    expect(readTitles(first)).toEqual(['3', '2']);
    const { meta } = first.body as { meta: { next_cursor: string } };
    expect(readTitles(await app.get(`/notes?limit=2&cursor=${meta.next_cursor}`))).toEqual(['1']);
  });

  it('searches, filters and sorts', async () => {
    await createTestNote({ title: 'b milk', isPinned: true });
    await createTestNote({ title: 'a MILK' });
    await createTestNote({ title: 'c', body: 'milk', isPinned: true });
    await createTestNote({ title: 'bread' });
    expect(readTitles(await app.get('/notes?search=milk&sort=title'))).toEqual(['a MILK', 'b milk', 'c']);
    expect(readTitles(await app.get('/notes?search=milk&sort=-title&is_pinned=true'))).toEqual(['c', 'b milk']);
    expect(readTitles(await app.get('/notes?is_pinned=false&search=&sort=title'))).toEqual(['a MILK', 'bread']);
  });
});

it('returns 500 without details when the database fails', async () => {
  vi.spyOn(notesService, 'find').mockRejectedValue(new Error('password=abc'));
  const { id } = await createTestNote();
  const answer = await app.get(`/notes/${id}`);
  expectError(answer, { statusCode: 500, message: messages.common.unexpected });
  expect(answer.text).not.toContain('password');
});

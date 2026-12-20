import { act, waitFor } from '@testing-library/react';
import { beforeEach, expect, it, vi } from 'vitest';
import { useCreateNote, useDeleteNote, useNote, useNotes, useUpdateNote } from '@/api/notes.hooks';
import { createAnswer } from '@tests/support/create-answer';
import { renderHookWithData } from '@tests/support/render-with-data';

const note = {
  id: '0190a000-0000-7000-8000-000000000001',
  title: 'Buy milk',
  body: null,
  is_pinned: true,
  created_at: '2026-12-19T13:05:00.000Z',
  updated_at: '2026-12-19T13:05:00.000Z',
};
const fetchMock = vi.fn<typeof fetch>();

beforeEach(() => {
  vi.stubGlobal('fetch', fetchMock);
});

it('lists notes with a search and a filter', async () => {
  fetchMock.mockImplementation(() => Promise.resolve(createAnswer([note], { nextCursor: null })));
  const { result } = renderHookWithData(() => useNotes({ search: 'milk', isPinned: true, sort: '-createdAt' }));
  await waitFor(() => {
    expect(result.current.items).toMatchObject([{ title: 'Buy milk', isPinned: true, createdAt: note.created_at }]);
  });
  expect(fetchMock.mock.lastCall?.[0]).toBe('/api/v1/notes?search=milk&is_pinned=true&sort=-created_at');
});

it('creates, changes and deletes a note, and loads what is shown again each time', async () => {
  fetchMock.mockImplementation(() => Promise.resolve(createAnswer(note)));
  const { result } = renderHookWithData(() => ({
    note: useNote(note.id),
    create: useCreateNote(),
    update: useUpdateNote(),
    remove: useDeleteNote(),
  }));
  await waitFor(() => {
    expect(result.current.note.data).toMatchObject({ title: 'Buy milk' });
  });
  await act(() => result.current.create.mutateAsync({ title: 'Buy milk' }));
  await act(() => result.current.update.mutateAsync({ id: note.id, isPinned: false }));
  await act(() => result.current.remove.mutateAsync(note.id));
  await waitFor(() => {
    expect(fetchMock).toHaveBeenCalledTimes(7);
  });
  const changes = fetchMock.mock.calls
    .map(([address, options]) => [options?.method, address, options?.body])
    .filter(([method]) => method !== 'GET');
  expect(changes).toEqual([
    ['POST', '/api/v1/notes', '{"title":"Buy milk"}'],
    ['PATCH', `/api/v1/notes/${note.id}`, '{"is_pinned":false}'],
    ['DELETE', `/api/v1/notes/${note.id}`, null],
  ]);
});

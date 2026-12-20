import { api } from '@/helpers/api';
import type { ListPage } from '@/hooks/use-api-list';
import type { components, paths } from '@/types/api';

export type Note = components['schemas']['Note'];
export type NoteCreate = components['schemas']['NoteCreate'];
export type NoteUpdate = components['schemas']['NoteUpdate'];
export type NotesQuery = Omit<NonNullable<paths['/api/v1/notes']['get']['parameters']['query']>, 'cursor'>;
type Request = { requestKey: string };

export function listNotes(query: NotesQuery, { cursor, signal }: ListPage) {
  return api.get<Note[]>('/notes', { query: { ...query, cursor }, signal });
}

export function getNote(id: string, signal: AbortSignal) {
  return api.get<Note>(`/notes/${id}`, { signal });
}

export function createNote(input: NoteCreate, request: Request) {
  return api.post<Note>('/notes', input, request);
}

export function updateNote({ id, ...changes }: NoteUpdate & { id: string }, request: Request) {
  return api.patch<Note>(`/notes/${id}`, changes, request);
}

export function deleteNote(id: string, request: Request) {
  return api.delete(`/notes/${id}`, request);
}

import { createNote, deleteNote, getNote, listNotes, type NotesQuery, updateNote } from '@/api/notes.api';
import { queryKeys } from '@/helpers/query-keys';
import { useApiList } from '@/hooks/use-api-list';
import { useApiMutation } from '@/hooks/use-api-mutation';
import { useApiQuery } from '@/hooks/use-api-query';

const refresh = [queryKeys.notes.all];

/** The notes that match a search and a filter, page by page. */
export function useNotes(query: NotesQuery = {}) {
  return useApiList({ queryKey: queryKeys.notes.list(query), load: (page) => listNotes(query, page) });
}

export function useNote(id: string) {
  return useApiQuery({ queryKey: queryKeys.notes.one(id), load: (signal) => getNote(id, signal) });
}

export function useCreateNote() {
  return useApiMutation({ send: createNote, refresh });
}

export function useUpdateNote() {
  return useApiMutation({ send: updateNote, refresh });
}

export function useDeleteNote() {
  return useApiMutation({ send: deleteNote, refresh });
}

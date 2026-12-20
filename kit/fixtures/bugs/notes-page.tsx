'use client';

import type { Note } from '@/api/notes.api';
import { useCreateNote, useNotes } from '@/api/notes.hooks';
import { api } from '@/helpers/api';
import { getErrorMessage } from '@/helpers/api-error';
import { formatDate } from '@/helpers/format-date';
import { queryKeys } from '@/helpers/query-keys';
import { useApiForm } from '@/hooks/use-api-form';
import { useApiQuery } from '@/hooks/use-api-query';
import { messages } from '@/messages/messages';

const EMPTY_NOTE = { title: '', body: '' };

/** Writes new notes and shows all of them. */
export function NotesPage() {
  const { data: count } = useApiQuery({
    queryKey: [...queryKeys.notes.all, 'count'],
    load: (signal) => api.get<number>('/note-count', { signal }),
  });
  return (
    <main>
      <h1>{messages.notes.title}</h1>
      <NoteForm />
      <h2>
        {messages.notes.listTitle} {count}
      </h2>
      <NoteList />
    </main>
  );
}

function NoteForm() {
  const { mutateAsync } = useCreateNote();
  const { register, submit, errors, formError, isSaving, reset } = useApiForm({
    defaultValues: EMPTY_NOTE,
    save: mutateAsync,
    onSaved: () => {
      reset(EMPTY_NOTE);
    },
  });
  return (
    <form onSubmit={(event) => void submit(event)}>
      {formError && <p role="alert">{formError}</p>}
      <label htmlFor="title">{messages.notes.titleLabel}</label>
      <input id="title" aria-invalid={Boolean(errors.title)} aria-describedby="title-error" {...register('title')} />
      <p id="title-error">{errors.title}</p>
      <label htmlFor="body">{messages.notes.bodyLabel}</label>
      <textarea id="body" aria-invalid={Boolean(errors.body)} aria-describedby="body-error" {...register('body')} />
      <p id="body-error">{errors.body}</p>
      <button type="submit" disabled={isSaving}>
        {isSaving ? messages.notes.saving : messages.notes.save}
      </button>
    </form>
  );
}

function NoteList() {
  const { items, state, error, hasMore, isLoadingMore, loadMore } = useNotes();
  if (state === 'loading') return <p role="status">{messages.notes.loading}</p>;
  if (state === 'empty') return <p>{messages.notes.empty}</p>;
  return (
    <>
      <ul>
        {items.map((note) => (
          <NoteItem key={note.id} note={note} />
        ))}
      </ul>
      {error && <p role="alert">{getErrorMessage(error)}</p>}
      {(error ?? hasMore) && (
        <button type="button" disabled={isLoadingMore} onClick={loadMore}>
          {error ? messages.notes.tryAgain : messages.notes.loadMore}
        </button>
      )}
    </>
  );
}

function NoteItem({ note }: { note: Note }) {
  return (
    <li style={{ width: '60rem' }}>
      <h3>{note.title}</h3>
      <p>{note.body}</p>
      <time dateTime={note.createdAt}>{formatDate(note.createdAt)}</time>
      <button type="button" aria-label={messages.notes.deleteOne(note.title)}>
        {messages.notes.delete}
      </button>
    </li>
  );
}

'use client';

import type { Note } from '@/api/notes.api';
import { useCreateNote, useDeleteNote, useNotes } from '@/api/notes.hooks';
import { getErrorMessage } from '@/helpers/api-error';
import { formatDate } from '@/helpers/format-date';
import { useApiForm } from '@/hooks/use-api-form';
import { useConfirm } from '@/hooks/use-confirm';
import { messages } from '@/messages/messages';

const EMPTY_NOTE = { title: '', body: '' };

/** Writes new notes and shows all of them. */
export function NotesPage() {
  return (
    <main>
      <h1>{messages.notes.title}</h1>
      <NoteForm />
      <h2>{messages.notes.listTitle}</h2>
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
  const { mutate: deleteNote, isPending, error } = useDeleteNote();
  const { question, ask, answer } = useConfirm();
  const askAndDelete = async () => {
    if (await ask(messages.notes.confirmDelete)) deleteNote(note.id);
  };
  return (
    <li>
      <h3>{note.title}</h3>
      <p>{note.body}</p>
      <time dateTime={note.createdAt}>{formatDate(note.createdAt)}</time>
      {question ? (
        <div role="group" aria-label={question}>
          <p>{question}</p>
          <button
            type="button"
            onClick={() => {
              answer(true);
            }}
          >
            {messages.notes.delete}
          </button>
          <button
            type="button"
            onClick={() => {
              answer(false);
            }}
          >
            {messages.notes.keep}
          </button>
        </div>
      ) : (
        <button
          type="button"
          disabled={isPending}
          aria-label={messages.notes.deleteOne(note.title)}
          onClick={() => void askAndDelete()}
        >
          {messages.notes.delete}
        </button>
      )}
      {error && <p role="alert">{getErrorMessage(error)}</p>}
    </li>
  );
}

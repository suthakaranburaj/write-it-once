'use client';

import { useState } from 'react';
import type { Note } from '@/api/notes.api';
import { useCreateNote, useDeleteNote, useNotes } from '@/api/notes.hooks';
import { getErrorMessage } from '@/helpers/api-error';
import { useApiForm } from '@/hooks/use-api-form';
import { useConfirm } from '@/hooks/use-confirm';
import { messages } from '@/messages/messages';

const EMPTY_NOTE = { title: '', body: '' };

/** Writes new notes and shows all of them. */
export function NotesPage() {
  const [color, setColor] = useState('white');
  return (
    <main style={{ background: color }}>
      <input
        aria-label={messages.notes.colorLabel}
        type="color"
        value={color}
        onChange={(event) => {
          setColor(event.target.value);
        }}
      />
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
  const [isOn, setIsOn] = useState(false);
  const { items, state, error, hasMore, isLoadingMore, loadMore } = useNotes(isOn ? { isPinned: true } : {});
  const newest = items
    .map((note) => note.createdAt)
    .toSorted((a, b) => a.localeCompare(b))
    .reverse()
    .at(0);
  if (state === 'loading') return <p role="status">{messages.notes.loading}</p>;
  if (state === 'empty') return <p>{messages.notes.empty}</p>;
  return (
    <>
      <button
        type="button"
        onClick={() => {
          setIsOn(!isOn);
        }}
      >
        {isOn ? messages.notes.allNotes : messages.notes.onlyPinned}
      </button>
      {newest && (
        <p>
          {messages.notes.newest} {newest.slice(8, 10) + '.' + newest.slice(5, 7) + '.' + newest.slice(0, 4)}
        </p>
      )}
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
      <time dateTime={note.createdAt}>
        {note.createdAt.slice(8, 10) + '.' + note.createdAt.slice(5, 7) + '.' + note.createdAt.slice(0, 4)}
      </time>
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

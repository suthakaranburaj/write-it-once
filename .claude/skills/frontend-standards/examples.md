# Examples for website code

The good examples are from the feature `notes`, and from a page that the kit was tested with.

## Data hooks

```ts good
/** The notes that match a search and a filter, page by page. */
export function useNotes(query: NotesQuery = {}) {
  return useApiList({ queryKey: queryKeys.notes.list(query), load: (page) => listNotes(query, page) });
}

// ...
export function useCreateNote() {
  return useApiMutation({ send: createNote, refresh });
}
```

```tsx bad
const [notes, setNotes] = useState([]);
useEffect(() => {
  fetch('/api/v1/notes')
    .then((answer) => answer.json())
    .then((answer) => setNotes(answer.data));
}, []);
```

The bad one has no loading state and no error, loads the same notes again in every component, and stays stale after a save.

## A form

```tsx good
  const { mutateAsync } = useCreateNote();
  const { register, submit, errors, formError, isSaving, reset } = useApiForm({
    defaultValues: EMPTY_NOTE,
    save: mutateAsync,
    // ...
      {formError && <p role="alert">{formError}</p>}
      <label htmlFor="title">{messages.notes.titleLabel}</label>
      <input id="title" aria-invalid={Boolean(errors.title)} aria-describedby="title-error" {...register('title')} />
      <p id="title-error">{errors.title}</p>
      // ...
      <button type="submit" disabled={isSaving}>
        {isSaving ? messages.notes.saving : messages.notes.save}
      </button>
```

```tsx bad
<form onSubmit={save}>
  <input placeholder="Title" onPaste={(event) => event.preventDefault()} />
  {error && <p style={{ color: 'red' }}>Error!</p>}
  <div onClick={save}>Save</div>
</form>
```

The bad one has no label, no button that the keyboard can reach, and an error that says neither where the problem is nor what to do.

## The four states of a list

```tsx good
  const { items, state, error, hasMore, isLoadingMore, loadMore } = useNotes();
  if (state === 'loading') return <p role="status">{messages.notes.loading}</p>;
  if (state === 'empty') return <p>{messages.notes.empty}</p>;
  // ...
      {error && <p role="alert">{getErrorMessage(error)}</p>}
      {(error ?? hasMore) && (
        <button type="button" disabled={isLoadingMore} onClick={loadMore}>
          {error ? messages.notes.tryAgain : messages.notes.loadMore}
        </button>
      )}
```

```tsx bad
const { items } = useNotes();
return items.map((note) => <NoteItem key={note.id} note={note} />);
```

In the bad one, "still loading", "nothing there" and "the server is down" all look the same: an empty page. `loadMore` also retries after an error.

## Texts

```ts good
  empty: 'There are no notes yet. Write the first one above.',
  // ...
  deleteOne: (title: string) => `Delete the note ${title}`,
```

```ts bad
  empty: 'No data',
  deleteOne: 'Click here',
```

The good button text says which note it deletes. Otherwise a screen reader announces ten buttons with the same name.

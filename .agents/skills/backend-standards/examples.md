# Examples for server code

Each good example is from the feature `notes`.

## Names

```ts good
const SORT_FIELDS = ['createdAt', 'title'];
const NEWEST_FIRST: Sort = { field: 'createdAt', direction: 'desc' };
```

```ts bad
const arr = ['createdAt', 'title'];
const temp: Sort = { field: 'createdAt', direction: 'desc' };
```

Without reading on, nobody knows what `arr` and `temp` are for.

## Exports

```ts good
export const notesFeature: Feature = { path: '/notes', router: notesRouter };
```

```ts bad
export { notesRouter } from './notes.routes';
export { noteCreateSchema } from './notes.types';
export { toAnswer } from './notes.controller';
```

The index file exports only what others really use, because everything exported has to stay stable.

## Messages

```ts good
const note = mustExist(await notesService.find(params.id), messages.notes.notFound);
```

```ts bad
const note = mustExist(await notesService.find(params.id), 'Not found!!');
```

The text is in one place, so it is corrected once, and a second language can be added later.

## Routes

```ts good
notesRouter.post('/', createNote);
documentPath({
  method: 'post',
  path: '/notes',
  summary: 'Save a new note',
  request: noteRequests.create,
  data: noteSchema,
  statusCode: HTTP_STATUS.created,
});
```

```ts bad
notesRouter.post('/', async (request, response) => {
  const note = await notesService.create(request.body);
  response.json(note);
});
```

The bad one has no docs, accepts any input, and returns the whole database row.

## API paths

```ts good
notesRouter.get('/:id', loadNote);
// ...
notesRouter.patch('/:id', changeNote);
```

```ts bad
notesRouter.get('/getNote/:id', loadNote);
notesRouter.post('/note_update', changeNote);
```

## Controller

```ts good
export const changeNote = validateRequest(noteRequests.change, async ({ params, body }, response) => {
  const note = await notesService.update(params.id, body);
  sendSuccess(response, { data: toAnswer(note), message: messages.notes.updated });
});
```

```ts bad
export const changeNote = validateRequest(noteRequests.change, async ({ params, body }, response) => {
  if (body.title && body.title.length > 200) throw AppError.badRequest('Too long');
  const old = await getDatabase().note.findFirst({ where: { id: params.id } });
  const note = await getDatabase().note.update({ where: { id: params.id }, data: { ...old, ...body } });
  sendSuccess(response, { data: note, message: 'ok' });
});
```

The schema checks the length, the service talks to the database, and `toAnswer` picks the fields.

## Service

```ts good
export const notesService = createBaseService<NoteRecord, NoteCreate, NoteUpdate>({
  // ...
  messages: messages.notes,
  searchFields: ['title', 'body'],
});
```

```ts bad
export async function saveNoteAndAnswer(request: Request, response: Response): Promise<void> {
  const note = await notesService.create(request.body as NoteCreate);
  response.status(201).json(note);
}
```

A service that knows the request can't be used by a script, a test or another feature. Add your own methods next to the standard ones: `{ ...createBaseService(...), markAsPaid }`.

## Errors

```ts good
export function mustExist<T>(record: T | null | undefined, message: string): T {
  if (record === null || record === undefined) throw AppError.notFound(message);
  return record;
}
```

```ts bad
try {
  return await notesService.find(id);
} catch {
  return null;
}
```

In the bad one, a database outage looks like a note that doesn't exist, and nobody finds the bug.

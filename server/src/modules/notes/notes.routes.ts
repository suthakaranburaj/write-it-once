import { Router } from 'express';
import { HTTP_STATUS } from '@/constants/http-status';
import { documentPath } from '@/docs/open-api';
import { changeNote, createNote, deleteNote, listNotes, loadNote } from '@/modules/notes/notes.controller';
import { noteRequests, noteSchema } from '@/modules/notes/notes.types';

export const notesRouter = Router();

notesRouter.get('/', listNotes);
documentPath({
  method: 'get',
  path: '/notes',
  summary: 'Load one page of notes',
  request: noteRequests.list,
  data: noteSchema,
  isList: true,
});

notesRouter.post('/', createNote);
documentPath({
  method: 'post',
  path: '/notes',
  summary: 'Save a new note',
  request: noteRequests.create,
  data: noteSchema,
  statusCode: HTTP_STATUS.created,
});

notesRouter.get('/:id', loadNote);
documentPath({
  method: 'get',
  path: '/notes/:id',
  summary: 'Load one note',
  request: noteRequests.load,
  data: noteSchema,
});

notesRouter.patch('/:id', changeNote);
documentPath({
  method: 'patch',
  path: '/notes/:id',
  summary: 'Update the fields that were sent',
  request: noteRequests.change,
  data: noteSchema,
});

notesRouter.delete('/:id', deleteNote);
documentPath({
  method: 'delete',
  path: '/notes/:id',
  summary: 'Delete a note',
  request: noteRequests.delete,
  data: null,
});

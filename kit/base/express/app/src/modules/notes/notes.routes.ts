import { Router } from 'express';
import { changeNote, createNote, deleteNote, listNotes, loadNote } from '@/modules/notes/notes.controller';

export const notesRouter = Router();

notesRouter.get('/', listNotes);
notesRouter.post('/', createNote);
notesRouter.get('/:id', loadNote);
notesRouter.patch('/:id', changeNote);
notesRouter.delete('/:id', deleteNote);

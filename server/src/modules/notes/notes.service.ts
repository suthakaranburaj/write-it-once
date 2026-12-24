import { createBaseService } from '@/database/base-service';
import { messages } from '@/messages';
import type { NoteCreate, NoteRecord, NoteUpdate } from '@/modules/notes/notes.types';

export const notesService = createBaseService<NoteRecord, NoteCreate, NoteUpdate>({
  model: 'Note',
  messages: messages.notes,
  searchFields: ['title', 'body'],
});

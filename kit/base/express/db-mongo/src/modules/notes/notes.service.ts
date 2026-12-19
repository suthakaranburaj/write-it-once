import { createBaseService } from '@/database/base-service';
import { messages } from '@/messages';
import { NoteModel } from '@/modules/notes/notes.model';
import type { NoteCreate, NoteRecord, NoteUpdate } from '@/modules/notes/notes.types';

export const notesService = createBaseService<NoteRecord, NoteCreate, NoteUpdate>({
  model: NoteModel,
  messages: messages.notes,
  searchFields: ['title', 'body'],
});

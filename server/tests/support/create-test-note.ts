import { newId } from '@/helpers/ids';
import { notesService } from '@/modules/notes/notes.service';
import type { NoteCreate, NoteRecord } from '@/modules/notes/notes.types';

/**
 * Saves a note for a test. Pass only the values the test is about, such as a createdAt in the past.
 * @words factory, example, data
 */
export function createTestNote(values: Partial<NoteRecord> = {}): Promise<NoteRecord> {
  const note: NoteCreate = { title: `Note ${newId()}`, ...values };
  return notesService.create(note);
}

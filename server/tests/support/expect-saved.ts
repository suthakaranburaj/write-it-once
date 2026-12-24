import { expect } from 'vitest';
import { notesService } from '@/modules/notes/notes.service';
import type { NoteRecord } from '@/modules/notes/notes.types';

/**
 * Reads a note again from the database and checks that it has these values.
 * @words assert, database, stored
 */
export async function expectSaved(id: string, values: Partial<NoteRecord>): Promise<void> {
  expect(await notesService.find(id)).toMatchObject({ id, ...values });
}

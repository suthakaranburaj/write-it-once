// expect: no-restricted-imports
import { notesService } from '@/modules/notes/notes.service';

export function countNotes(): Promise<number> {
  return notesService.count();
}

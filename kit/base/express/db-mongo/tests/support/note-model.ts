import type { ModelName } from '@/database/models';
import { NoteModel } from '@/modules/notes/notes.model';

/**
 * The model of the notes, for helpers that take a model.
 * @words mongoose, collection
 */
export const noteModel: ModelName = NoteModel;

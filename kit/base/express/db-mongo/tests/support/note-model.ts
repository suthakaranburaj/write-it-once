import type { ModelName } from '@/database/models';
import { NoteModel } from '@/modules/notes/notes.model';

/**
 * The notes model, for testing helpers that take a model.
 * @words mongoose, collection
 */
export const noteModel: ModelName = NoteModel;

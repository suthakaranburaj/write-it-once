import { model, Schema } from 'mongoose';
import { idField, schemaOptions } from '@/database/models';

const noteSchema = new Schema(
  {
    _id: idField,
    title: { type: String, required: true, maxlength: 200, unique: true },
    body: { type: String, default: null },
    isPinned: { type: Boolean, required: true, default: false },
  },
  { ...schemaOptions, collection: 'notes' },
);
// For the list, which shows the newest notes first.
noteSchema.index({ createdAt: 1, _id: 1 });

export const NoteModel = model('Note', noteSchema);

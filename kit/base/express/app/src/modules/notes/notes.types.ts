import { z } from 'zod';
import { idSchema, listOptionsSchema } from '@/helpers/input';

const MAX_TITLE_LENGTH = 200;

/** What the API shows of a note. A field that is not here never leaves the server. */
export const noteSchema = z
  .object({
    id: idSchema,
    title: z.string(),
    body: z.string().nullable(),
    isPinned: z.boolean(),
    createdAt: z.date(),
    updatedAt: z.date(),
  })
  .meta({ id: 'Note' });
export const noteCreateSchema = z
  .object({
    title: z.string().trim().min(1).max(MAX_TITLE_LENGTH),
    body: z.string().nullable().optional(),
    isPinned: z.boolean().optional(),
  })
  .meta({ id: 'NoteCreate' });
export const noteUpdateSchema = noteCreateSchema.partial().meta({ id: 'NoteUpdate' });

const params = z.object({ id: idSchema });
/** What each request has to look like. */
export const noteRequests = {
  list: { query: listOptionsSchema.extend({ isPinned: z.stringbool().meta({ type: 'boolean' }).optional() }) },
  create: { body: noteCreateSchema },
  load: { params },
  change: { params, body: noteUpdateSchema },
  delete: { params },
};

export type NoteRecord = z.output<typeof noteSchema>;
export type NoteCreate = z.output<typeof noteCreateSchema>;
export type NoteUpdate = z.output<typeof noteUpdateSchema>;

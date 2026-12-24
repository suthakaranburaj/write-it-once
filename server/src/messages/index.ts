import { commonMessages } from '@/messages/common.messages';
import { databaseMessages } from '@/messages/database.messages';
import { docsMessages } from '@/messages/docs.messages';
import { helperMessages } from '@/messages/helpers.messages';
import { notesMessages } from '@/messages/notes.messages';
import { serverMessages } from '@/messages/server.messages';
import { validationMessages } from '@/messages/validation.messages';

/** Every text that users or the log get to see, with one file per feature. */
export const messages = {
  common: commonMessages,
  database: databaseMessages,
  docs: docsMessages,
  helpers: helperMessages,
  notes: notesMessages,
  server: serverMessages,
  validation: validationMessages,
} as const;

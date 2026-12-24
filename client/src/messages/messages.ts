import { commonMessages } from '@/messages/common.messages';
import { notesMessages } from '@/messages/notes.messages';
import { valuesMessages } from '@/messages/values.messages';

/** Every text that users get to see, with one file per feature. */
export const messages = {
  common: commonMessages,
  notes: notesMessages,
  values: valuesMessages,
} as const;

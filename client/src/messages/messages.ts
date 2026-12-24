import { commonMessages } from '@/messages/common.messages';
import { notesMessages } from '@/messages/notes.messages';
import { valuesMessages } from '@/messages/values.messages';

/** Every text that a user sees. One file for each feature. */
export const messages = {
  common: commonMessages,
  notes: notesMessages,
  values: valuesMessages,
} as const;

import { commonMessages } from '@/messages/common.messages';
import { notesMessages } from '@/messages/notes.messages';

/** Every text that a user sees. One file for each feature. */
export const messages = {
  common: commonMessages,
  notes: notesMessages,
} as const;

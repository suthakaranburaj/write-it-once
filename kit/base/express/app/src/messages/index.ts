import { commonMessages } from '@/messages/common.messages';
import { serverMessages } from '@/messages/server.messages';
import { validationMessages } from '@/messages/validation.messages';

/** Every text that a user or the log shows. One file for each feature. */
export const messages = {
  common: commonMessages,
  server: serverMessages,
  validation: validationMessages,
} as const;

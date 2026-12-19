import { commonMessages } from '@/messages/common.messages';
import { helperMessages } from '@/messages/helpers.messages';
import { serverMessages } from '@/messages/server.messages';
import { validationMessages } from '@/messages/validation.messages';

/** Every text that a user or the log shows. One file for each feature. */
export const messages = {
  common: commonMessages,
  helpers: helperMessages,
  server: serverMessages,
  validation: validationMessages,
} as const;

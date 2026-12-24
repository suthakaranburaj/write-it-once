export const commonMessages = {
  unexpected: 'Something went wrong. Please try again.',
  wrongInput: 'Please check the marked fields.',
  brokenJson: 'The request is not valid JSON.',
  wrongId: 'This id is not valid.',
  unknownPath: 'This address does not exist.',
  tooManyRequests: 'Too many requests. Please wait a minute and try again.',
  tooLarge: 'This request is too large.',
  stillSaving: 'This is still being saved. Please wait a moment and check the list.',
  wrongRequestKey: 'The Idempotency-Key header can have at most 100 characters.',
  otherData: 'This request was already sent with different data.',
  linkedRecord: 'This belongs to something that does not exist, or something else still needs it.',
} as const;

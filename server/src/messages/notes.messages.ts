export const notesMessages = {
  created: 'Note saved.',
  updated: 'Note updated.',
  deleted: 'Note deleted.',
  loaded: 'Note loaded.',
  listed: 'Notes loaded.',
  notFound: 'This note does not exist.',
  alreadyExists: 'A note with this title already exists.',
  seeded: (count: number) => `Added ${count} example notes.`,
  alreadySeeded: 'The database already has notes, so nothing was added.',
} as const;

export const notesMessages = {
  created: 'Note saved.',
  updated: 'Note updated.',
  deleted: 'Note deleted.',
  loaded: 'Note loaded.',
  listed: 'Notes loaded.',
  notFound: 'This note does not exist.',
  alreadyExists: 'A note with this title already exists.',
  seeded: (count: number) => `${count} example notes are saved.`,
  alreadySeeded: 'The database has notes already, so nothing was added.',
} as const;

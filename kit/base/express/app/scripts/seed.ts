// Adds example notes to an empty database: npm run database:seed -w server
import { messages } from '@/messages';
import { notesService } from '@/modules/notes/notes.service';
import { runScript } from './run-script';

const EXAMPLES = [
  { title: 'Welcome', body: 'This is an example note. Change it or delete it.', isPinned: true },
  { title: 'Buy milk', body: '2 litres, and bread.' },
  { title: 'Read chapter 3', body: 'Write down every word that is new.' },
  { title: 'Call the library', body: null },
  { title: 'Ideas for the project', body: 'A search, a list, a page for each thing.', isPinned: true },
  { title: 'தமிழ், हिन्दी and emoji work too 🎉', body: null },
];

await runScript(async () => {
  if ((await notesService.count()) > 0) {
    console.log(messages.notes.alreadySeeded);
    return;
  }
  const count = await notesService.createMany(EXAMPLES);
  console.log(messages.notes.seeded(count));
});

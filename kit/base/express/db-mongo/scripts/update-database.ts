// Brings collections, validation rules, indexes and old data up to date: npm run database:update -w server
import { updateDatabase } from '@/database/update-database';
import { messages } from '@/messages';
import { runScript } from './run-script';
// These two imports register every model.
import '@/database/request-keys';
import '@/routes';

await runScript(async () => {
  await updateDatabase();
  console.log(messages.database.updated);
});

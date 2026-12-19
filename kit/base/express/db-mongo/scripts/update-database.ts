// Brings the collections, their rules and indexes, and old data up to date: npm run database:update -w server
import { updateDatabase } from '@/database/update-database';
import { messages } from '@/messages';
import { runScript } from './run-script';
// These two bring every model with them.
import '@/database/request-keys';
import '@/routes';

await runScript(async () => {
  await updateDatabase();
  console.log(messages.database.updated);
});

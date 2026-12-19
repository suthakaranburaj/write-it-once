// Gives the tests a file of their own beside the real one: npm run database:test -w server
import path from 'node:path';
import { messages } from '@/messages';
import { getSettings } from '@/settings';
import { runScript } from './run-script';
import { writeSetting } from './write-setting';

await runScript(() => {
  // The file itself is made when the tests run for the first time.
  const url = getSettings().databaseUrl.replace(/(\.\w+)?$/, '_test$1');
  writeSetting('TEST_DATABASE_URL', url);
  console.log(messages.database.testDatabaseReady(path.basename(url)));
  return Promise.resolve();
});

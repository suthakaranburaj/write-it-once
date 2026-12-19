// Gives the tests a database of their own beside the real one: npm run database:test -w server
import mongoose from 'mongoose';
import { StartError } from '@/helpers/errors';
import { messages } from '@/messages';
import { getSettings } from '@/settings';
import { runScript } from './run-script';
import { writeSetting } from './write-setting';

const ADDRESS = /^(mongodb(?:\+srv)?:\/\/[^/?]+)\/?([^?]*)(\?.*)?$/;

await runScript(async () => {
  const [, server, realName, options = ''] = ADDRESS.exec(getSettings().databaseUrl) ?? [];
  if (!server) {
    throw new StartError(messages.server.wrongSettings(`DATABASE_URL (${messages.server.settings.DATABASE_URL})`));
  }
  // Without a name in the address, MongoDB uses the one called "test".
  const name = `${decodeURIComponent(realName || 'test')}_test`;
  try {
    // MongoDB makes a database when something is written into it. The tests put their collections there later.
    const finished = mongoose.connection.useDb(name).collection('database_changes');
    await finished.createIndex({ doneAt: 1 });
  } catch (error) {
    throw new StartError(messages.database.testDatabaseRefused(name), { cause: error });
  }
  writeSetting('TEST_DATABASE_URL', `${server}/${encodeURIComponent(name)}${options}`);
  console.log(messages.database.testDatabaseReady(name));
});

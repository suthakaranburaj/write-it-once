// Creates a test database next to the real one: npm run database:test -w server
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
  // Without a database name in the URL, MongoDB uses "test".
  const name = `${decodeURIComponent(realName || 'test')}_test`;
  try {
    // MongoDB creates a database on the first write. The tests add their collections later.
    const finished = mongoose.connection.useDb(name).collection('database_changes');
    await finished.createIndex({ doneAt: 1 });
  } catch (error) {
    throw new StartError(messages.database.testDatabaseRefused(name), { cause: error });
  }
  writeSetting('TEST_DATABASE_URL', `${server}/${encodeURIComponent(name)}${options}`);
  console.log(messages.database.testDatabaseReady(name));
});

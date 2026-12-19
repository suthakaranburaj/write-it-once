import { writeSync } from 'node:fs';
import { createApp } from '@/app';
import { closeDatabase, connectDatabase } from '@/database/connection';
import { requestKeys } from '@/database/request-keys';
import { runInBackground } from '@/helpers/background';
import { StartError } from '@/helpers/errors';
import { EXIT_CODES, startServer } from '@/server-life';
import { getSettings } from '@/settings';

try {
  const { serverHost, serverPort } = getSettings();
  await startServer({ app: createApp(), host: serverHost, port: serverPort, closeDatabase });
  runInBackground('prepare database', async () => {
    await connectDatabase();
    await requestKeys.deleteExpired(new Date());
  });
} catch (error) {
  if (!(error instanceof StartError)) throw error;
  // Written at once, because the process ends in the next line.
  writeSync(process.stderr.fd, `${error.message}\n`);
  process.exit(EXIT_CODES.cannotStart);
}

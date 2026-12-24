// A real server for server-life.test.ts. Its only endpoint takes half a second.
import { setTimeout as wait } from 'node:timers/promises';
import express from 'express';
import { runInBackground } from '@/helpers/background';
import { logger } from '@/helpers/logger';
import { startServer } from '@/server-life';

const app = express();
app.get('/slow', async (_request, response) => {
  runInBackground('slow work', async () => {
    await wait(700);
    logger.info('background work done');
  });
  await wait(500);
  response.send('done');
});

await startServer({
  app,
  host: '127.0.0.1',
  port: Number(process.argv[2]),
  closeDatabase: async () => {
    await wait(10);
    logger.info('database closed');
  },
});

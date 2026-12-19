// A real server for server-life.test.ts. Shortly after the start something happens outside of any request.
import express from 'express';
import { logger } from '@/helpers/logger';
import { startServer } from '@/server-life';

const [port, event] = process.argv.slice(2);

await startServer({
  app: express(),
  host: '127.0.0.1',
  port: Number(port),
  closeDatabase: () => {
    logger.info('database closed');
    return Promise.resolve();
  },
});

setTimeout(() => {
  if (event === 'throw') throw new Error('planted error');
  if (event === 'reject') void Promise.reject(new Error('planted error'));
  if (event === 'SIGINT' || event === 'SIGTERM') process.emit(event);
}, 50);

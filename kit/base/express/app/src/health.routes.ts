import { readFileSync } from 'node:fs';
import { Router } from 'express';
import { HTTP_STATUS } from '@/constants/http-status';
import { pingDatabase } from '@/database/connection';
import { sendSuccess } from '@/helpers/answers';
import { messages } from '@/messages';

const PROJECT_FILE = new URL('../../kit.config.json', import.meta.url);

export const healthRouter = Router();

healthRouter.get('/', async (_request, response) => {
  const { name } = JSON.parse(readFileSync(PROJECT_FILE, 'utf8')) as { name: string };
  const isHealthy = await pingDatabase();
  const status = isHealthy ? 'ok' : 'down';
  sendSuccess(response, {
    data: { status, project: name, database: status },
    message: isHealthy ? messages.server.healthy : messages.database.notReachable,
    statusCode: isHealthy ? HTTP_STATUS.ok : HTTP_STATUS.notReady,
  });
});

import { readFileSync } from 'node:fs';
import { Router } from 'express';
import { z } from 'zod';
import { HTTP_STATUS } from '@/constants/http-status';
import { pingDatabase } from '@/database/connection';
import { documentPath } from '@/docs/open-api';
import { sendSuccess } from '@/helpers/answers';
import { messages } from '@/messages';
import type { Feature } from '@/routes';

const PROJECT_FILE = new URL('../../kit.config.json', import.meta.url);

const status = z.enum(['ok', 'down']);
const healthSchema = z.object({ status, project: z.string(), database: status }).meta({ id: 'Health' });

const healthRouter = Router();
export const healthFeature: Feature = { path: '/health', router: healthRouter };

healthRouter.get('/', async (_request, response) => {
  const { name } = JSON.parse(readFileSync(PROJECT_FILE, 'utf8')) as { name: string };
  const isHealthy = await pingDatabase();
  const state = isHealthy ? 'ok' : 'down';
  sendSuccess(response, {
    data: { status: state, project: name, database: state },
    message: isHealthy ? messages.server.healthy : messages.database.notReachable,
    statusCode: isHealthy ? HTTP_STATUS.ok : HTTP_STATUS.notReady,
  });
});
documentPath({
  method: 'get',
  path: '/health',
  summary: 'Check whether the server and its database work',
  data: healthSchema,
});

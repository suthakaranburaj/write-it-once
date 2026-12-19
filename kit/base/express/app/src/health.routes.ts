import { readFileSync } from 'node:fs';
import { Router } from 'express';
import { sendSuccess } from '@/helpers/answers';
import { messages } from '@/messages';

const PROJECT_FILE = new URL('../../kit.config.json', import.meta.url);

export const healthRouter = Router();

healthRouter.get('/', (_request, response) => {
  const { name } = JSON.parse(readFileSync(PROJECT_FILE, 'utf8')) as { name: string };
  sendSuccess(response, { data: { status: 'ok', project: name }, message: messages.server.healthy });
});

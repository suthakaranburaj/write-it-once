import cors from 'cors';
import express, { type Express } from 'express';
import helmet from 'helmet';
import { API_PREFIX } from '@/constants/addresses';
import { BODY_LIMIT_KB, REQUESTS_PER_MINUTE } from '@/constants/limits';
import { createDocsRouter } from '@/docs/docs.routes';
import { healthFeature } from '@/health.routes';
import { logger } from '@/helpers/logger';
import { errorHandler } from '@/middleware/error-handler';
import { preventDuplicate } from '@/middleware/prevent-duplicate';
import { limitRequests } from '@/middleware/request-limit';
import { requestLog } from '@/middleware/request-log';
import { unknownPath } from '@/middleware/unknown-path';
import { setValidationTexts } from '@/middleware/validation-texts';
import { type Feature, features as allFeatures } from '@/routes';
import { getSettings } from '@/settings';

/** Builds the Express app. The order matters: each middleware only sees what the ones before it let through. */
export function createApp({
  features = allFeatures,
  requestsPerMinute = REQUESTS_PER_MINUTE,
}: { features?: Feature[]; requestsPerMinute?: number } = {}): Express {
  const settings = getSettings();
  logger.level = settings.logLevel;
  setValidationTexts();

  const app = express();
  app.set('trust proxy', settings.trustedProxies);
  app.use(requestLog);
  app.use(helmet());
  app.use(cors({ origin: [...settings.allowedOrigins] }));
  app.use(limitRequests(requestsPerMinute));
  app.use(express.json({ limit: `${BODY_LIMIT_KB}kb` }));
  app.use(preventDuplicate);
  if (settings.environment !== 'production') app.use(API_PREFIX, createDocsRouter());
  for (const { path, router } of [healthFeature, ...features]) app.use(`${API_PREFIX}${path}`, router);
  app.use(unknownPath);
  app.use(errorHandler);
  return app;
}

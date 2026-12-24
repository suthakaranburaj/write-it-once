import { Router } from 'express';
import helmet from 'helmet';
import swaggerUi from 'swagger-ui-express';
import { buildOpenApi } from '@/docs/open-api';
import { sendFile } from '@/helpers/answers';

/** Serves the API docs as a page and as JSON. Development only. */
export function createDocsRouter(): Router {
  const document = buildOpenApi();
  const router = Router();
  router.get('/docs.json', (_request, response) => {
    sendFile(response, {
      content: JSON.stringify(document),
      fileName: 'docs.json',
      contentType: 'application/json',
    });
  });
  // Without this, the browser requests the page's assets over HTTPS, which a local server doesn't offer.
  const looserRules = helmet.contentSecurityPolicy({ directives: { upgradeInsecureRequests: null } });
  router.use('/docs', looserRules, swaggerUi.serve, swaggerUi.setup(document));
  return router;
}

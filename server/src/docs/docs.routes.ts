import { Router } from 'express';
import helmet from 'helmet';
import swaggerUi from 'swagger-ui-express';
import { buildOpenApi } from '@/docs/open-api';
import { sendFile } from '@/helpers/answers';

/** Makes the page with the API docs, and the same as JSON. It is only there while developing. */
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
  // Without this, a browser asks for the files of the page with https, which a server on your own PC doesn't have.
  const looserRules = helmet.contentSecurityPolicy({ directives: { upgradeInsecureRequests: null } });
  router.use('/docs', looserRules, swaggerUi.serve, swaggerUi.setup(document));
  return router;
}

// Prints the OpenAPI document as JSON: npm run --silent openapi -w server
import { buildOpenApi, describeMissingDocs } from '@/docs/open-api';
import { healthFeature } from '@/health.routes';
import { features } from '@/routes';

const problem = describeMissingDocs([...features, healthFeature]);
if (problem) {
  console.error(problem);
  process.exitCode = 1;
} else {
  console.log(JSON.stringify(buildOpenApi(), null, 2));
}

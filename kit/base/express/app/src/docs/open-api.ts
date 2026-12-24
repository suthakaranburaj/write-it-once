import { OpenApiGeneratorV31, OpenAPIRegistry, type RouteConfig } from '@asteasolutions/zod-to-openapi';
import { z, type ZodObject, type ZodType } from 'zod';
import { API_PREFIX } from '@/constants/addresses';
import { HTTP_STATUS } from '@/constants/http-status';
import { isFreeForm, toSnakeName } from '@/helpers/case-names';
import { StartError } from '@/helpers/errors';
import { messages } from '@/messages';
import type { RequestSchemas } from '@/middleware/validate-request';
import type { Feature } from '@/routes';

type PathDefinition = {
  method: 'get' | 'post' | 'patch' | 'put' | 'delete';
  /** The route including the path of its feature: /notes/:id */
  path: string;
  summary: string;
  request?: RequestSchemas;
  /** The schema of `data` in the response, or null. With isList, the schema of a single item. */
  data: ZodType | null;
  isList?: boolean;
  statusCode?: number;
};
type OpenApiDocument = ReturnType<OpenApiGeneratorV31['generateDocument']>;

type Definition = OpenAPIRegistry['definitions'][number];

const registry = new OpenAPIRegistry();

const answerSchema = z.object({
  success: z.boolean(),
  statusCode: z.int(),
  message: z.string(),
  data: z.null(),
  errors: z.array(z.object({ field: z.string(), message: z.string() })),
  requestId: z.uuid(),
});
const metaSchema = z.object({ limit: z.int(), nextCursor: z.string().nullable() });
const errorSchema = answerSchema.meta({ id: 'ErrorAnswer' });

/** Adds an endpoint to the API docs. Call it right below the route. */
export function documentPath(definition: PathDefinition): void {
  const { method, path, summary, request = {}, data, isList = false, statusCode = HTTP_STATUS.ok } = definition;
  const shown = data ?? z.null();
  const answer = answerSchema.extend({ data: isList ? z.array(shown) : shown, ...(isList && { meta: metaSchema }) });
  registry.registerPath({
    method,
    path: toDocsPath(path),
    summary,
    tags: [path.split('/')[1] ?? ''],
    request: {
      params: request.params as ZodObject | undefined,
      query: request.query as ZodObject | undefined,
      ...(request.body && { body: { required: true, content: asJson(request.body) } }),
    },
    responses: {
      [statusCode]: { description: messages.docs.answer, content: asJson(answer) },
      default: { description: messages.docs.error, content: asJson(errorSchema) },
    },
  } satisfies RouteConfig);
}

/** Builds the OpenAPI document from every endpoint registered with documentPath. */
export function buildOpenApi(): OpenApiDocument {
  try {
    return toSnakeDocument(generate(registry.definitions)) as OpenApiDocument;
  } catch (error) {
    const addresses = registry.definitions.filter((definition) => !canDescribe(definition)).flatMap(getAddress);
    if (addresses.length === 0) throw error;
    throw new StartError(messages.docs.cannotDescribe(addresses.join(', ')));
  }
}

function generate(definitions: Definition[]): OpenApiDocument {
  return new OpenApiGeneratorV31(definitions).generateDocument({
    openapi: '3.1.0',
    info: { title: messages.docs.title, version: '1' },
  });
}

function canDescribe(definition: Definition): boolean {
  try {
    generate([definition]);
    return true;
  } catch {
    return false;
  }
}

function getAddress(definition: Definition): string[] {
  return definition.type === 'route' ? [`${definition.route.method.toUpperCase()} ${definition.route.path}`] : [];
}

/** Lists the endpoints of all features, such as GET /api/v1/notes/{id}. */
// shortcut: routers nested inside a feature's router are not found, give them a feature of their own.
export function listRoutes(features: Feature[]): string[] {
  return features.flatMap(({ path, router }) =>
    router.stack.flatMap(({ route }) => {
      if (!route) return [];
      const { methods } = route as unknown as { methods: Record<string, boolean> };
      const address = toDocsPath(`${path}${route.path}`.replace(/\/$/, ''));
      return Object.keys(methods).map((method) => `${method.toUpperCase()} ${address}`);
    }),
  );
}

/** Returns a message that names the undocumented endpoints, or null if there are none. */
export function describeMissingDocs(features: Feature[]): string | null {
  const documented = registry.definitions.flatMap(getAddress);
  const missing = listRoutes(features).filter((address) => !documented.includes(address));
  return missing.length > 0 ? messages.docs.missing(missing.join(', ')) : null;
}

function asJson(schema: ZodType) {
  return { 'application/json': { schema } };
}

function toDocsPath(path: string): string {
  return `${API_PREFIX}${path.replace(/:(\w+)/g, '{$1}')}`;
}

/** Schemas use camelCase names, while the JSON of the API uses snake_case. */
function toSnakeDocument(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(toSnakeDocument);
  if (typeof value !== 'object' || value === null) return value;
  const entries = Object.entries(value).map(([key, inside]: [string, unknown]) => {
    if (key === 'properties') return [key, renameProperties(inside as object)];
    if (key === 'required' && Array.isArray(inside)) return [key, inside.map((name) => toSnakeName(String(name)))];
    if (key === 'name' && 'in' in value) return [key, toSnakeName(String(inside))];
    return [key, toSnakeDocument(inside)];
  });
  return Object.fromEntries(entries) as unknown;
}

function renameProperties(properties: object): object {
  return Object.fromEntries(
    Object.entries(properties).map(([name, schema]) => [
      toSnakeName(name),
      isFreeForm(name) ? schema : toSnakeDocument(schema),
    ]),
  );
}

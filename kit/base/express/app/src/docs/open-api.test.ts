import { execFileSync } from 'node:child_process';
import { Router } from 'express';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { z, type ZodType } from 'zod';
import { API_PREFIX } from '@/constants/addresses';
import { buildOpenApi, describeMissingDocs, listRoutes } from '@/docs/open-api';
import { healthFeature } from '@/health.routes';
import { messages } from '@/messages';
import { features } from '@/routes';
import { getSettings } from '@/settings';
import { createTestApp } from '@tests/support/create-test-app';
import { expectError } from '@tests/support/expect-error';

vi.mock(import('@/settings'), { spy: true });

type Operation = { parameters?: { name: string; schema: object }[]; responses: Record<string, unknown> };
type Schema = { properties: Record<string, object>; required?: string[] };
type Document = { paths: Record<string, Record<string, Operation>>; components: { schemas: Record<string, Schema> } };

const readDocument = () => buildOpenApi() as unknown as Document;

afterEach(() => {
  vi.restoreAllMocks();
  process.exitCode = undefined;
});

it('documents every path, and no path that does not exist', () => {
  const documented = Object.entries(readDocument().paths).flatMap(([path, operations]) =>
    Object.keys(operations).map((method) => `${method.toUpperCase()} ${path}`),
  );
  expect(documented.sort()).toEqual(listRoutes([...features, healthFeature]).sort());
  expect(documented).toContain(`PATCH ${API_PREFIX}/notes/{id}`);
  expect(documented).toContain(`GET ${API_PREFIX}/notes`);
});

describe('the document', () => {
  it('uses snake_case names in schemas, required lists and query names', () => {
    const { paths, components } = readDocument();
    expect(Object.keys(components.schemas.Note?.properties ?? {})).toContain('created_at');
    expect(components.schemas.Note?.required).toContain('is_pinned');
    const query = paths[`${API_PREFIX}/notes`]?.get?.parameters ?? [];
    expect(query.map(({ name }) => name)).toEqual(['limit', 'cursor', 'sort', 'search', 'is_pinned']);
    expect(query.at(-1)?.schema).toEqual({ type: 'boolean' });
    expect(JSON.stringify(readDocument())).not.toMatch(/createdAt|isPinned|statusCode|nextCursor|requestId/);
  });

  it('has the schemas Note, NoteCreate and NoteUpdate', () => {
    const { schemas } = readDocument().components;
    expect(Object.keys(schemas)).toEqual(expect.arrayContaining(['Note', 'NoteCreate', 'NoteUpdate']));
    expect(schemas.NoteCreate?.required).toEqual(['title']);
    expect(schemas.NoteUpdate).not.toHaveProperty('required');
  });

  it('shows the standard response format for a list, a record and an error', () => {
    const { paths, components } = readDocument();
    const readAnswer = (method: string, path: string, status: string) =>
      JSON.stringify(paths[`${API_PREFIX}${path}`]?.[method]?.responses[status]);
    expect(readAnswer('get', '/notes', '200')).toMatch(/"data":\{"type":"array".*Note.*next_cursor/);
    expect(readAnswer('post', '/notes', '201')).toContain('"data":{"$ref":"#/components/schemas/Note"}');
    expect(readAnswer('delete', '/notes/{id}', '200')).toContain('"data":{"type":"null"}');
    expect(readAnswer('delete', '/notes/{id}', 'default')).toContain('ErrorAnswer');
    expect(components.schemas.ErrorAnswer?.required).toContain('request_id');
  });
});

describe('the script', () => {
  const tags = { path: '/tags' as const, router: Router().get('/', () => undefined) };

  it('can write it without a database and without settings', () => {
    const environment = { SystemRoot: process.env.SystemRoot, SERVER_PORT: 'not-a-port', DATABASE_URL: '' };
    const options = { env: environment, encoding: 'utf8' as const };
    const output = execFileSync(process.execPath, ['--import', 'tsx', 'scripts/write-open-api.ts'], options);
    expect(JSON.parse(output)).toEqual(buildOpenApi());
  });

  it('names a path without docs and exits with 1', async () => {
    expect(describeMissingDocs(features)).toBeNull();
    const showError = vi.spyOn(console, 'error').mockReturnValue();
    const showText = vi.spyOn(console, 'log').mockReturnValue();
    features.push(tags);
    await import('../../scripts/write-open-api').finally(() => features.pop());
    expect(showError).toHaveBeenCalledExactlyOnceWith(
      'These endpoints are missing from the API docs: GET /api/v1/tags. Add documentPath(...) next to the route.',
    );
    expect(showText).not.toHaveBeenCalled();
    expect(process.exitCode).toBe(1);
  });
});

describe('the page', () => {
  it('is available in development', async () => {
    const page = await createTestApp().get('/docs/');
    expect(page.status).toBe(200);
    expect(page.headers['content-type']).toContain('text/html');
    expect((await createTestApp().get('/docs')).headers.location).toBe('/api/v1/docs/');
    expect((await createTestApp().get('/docs.json')).body).toEqual(buildOpenApi());
  });

  it('is not available in production', async () => {
    const settings = getSettings();
    vi.mocked(getSettings).mockReturnValue({ ...settings, environment: 'production' });
    const app = createTestApp();
    for (const path of ['/docs', '/docs/', '/docs.json']) expectError(await app.get(path), { statusCode: 404 });
  });
});

it('names the endpoint whose schema it cannot describe, takes a type from meta, and keeps names inside free-form JSON', async () => {
  vi.resetModules();
  const docs = await import('@/docs/open-api');
  const addPath = (path: string, extraJson: ZodType) => {
    docs.documentPath({ method: 'post', path, summary: 'x', data: null, request: { body: z.object({ extraJson }) } });
  };
  addPath('/settings', z.json().meta({ type: 'object' }));
  expect(JSON.stringify(docs.buildOpenApi())).toContain('"extra_json":{"type":"object"}');
  addPath('/themes', z.object({ fontSize: z.number() }));
  expect(JSON.stringify(docs.buildOpenApi())).toContain('"extra_json":{"type":"object","properties":{"fontSize"');
  addPath('/things', z.json());
  expect(() => docs.buildOpenApi()).toThrow(messages.docs.cannotDescribe('POST /api/v1/things'));
});

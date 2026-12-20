// Writes the types of the API for the frontend from the API docs of the server: node scripts/api-types.mjs [--check]
import path from 'node:path';
import { readProject } from './lib/project.mjs';
import { runTool } from './lib/run-tool.mjs';
import { runScript, updateWrittenFile } from './lib/written-file.mjs';

const NOTE = "// Written by scripts/api-types.mjs from the API docs of the server. Don't change it by hand.\n\n";

await runScript(async () => {
  const { root, hasFrontend } = readProject();
  const docs = await readApiDocs(root);
  // With only the API there is nobody who needs the types. Reading the docs has shown whether an address is missing.
  if (!hasFrontend) return;
  const { default: createTypes, astToString } = await import('openapi-typescript');
  const types = astToString(await createTypes(toCamelDocs(docs))).replaceAll('\r\n', '\n');
  const command = 'node scripts/api-types.mjs';
  updateWrittenFile({ root, file: 'client/src/types/api.ts', content: NOTE + types, command });
});

async function readApiDocs(root) {
  const cwd = path.join(root, 'server');
  const { exitCode, output, stdout } = await runTool('tsx', ['scripts/write-open-api.ts'], { cwd });
  if (exitCode !== 0) throw new Error(output.trim());
  return JSON.parse(stdout);
}

/** The API has snake_case names, and the api helper of the frontend turns them into camelCase. */
function toCamelDocs(value) {
  if (Array.isArray(value)) return value.map(toCamelDocs);
  if (typeof value !== 'object' || value === null) return value;
  const entries = Object.entries(value).map(([key, inside]) => {
    if (key === 'properties') return [key, renameProperties(inside)];
    if (key === 'required' && Array.isArray(inside)) return [key, inside.map(toCamelName)];
    if (key === 'name' && value.in === 'query') return [key, toCamelName(inside)];
    return [key, toCamelDocs(inside)];
  });
  return Object.fromEntries(entries);
}

/** The inside of a field that ends in _json belongs to the user and keeps its names, the same as in the api helper. */
function renameProperties(properties) {
  return Object.fromEntries(
    Object.entries(properties).map(([name, schema]) => [
      toCamelName(name),
      name.endsWith('_json') ? schema : toCamelDocs(schema),
    ]),
  );
}

/** The same rule as in server/src/helpers/case-names.ts: created_at becomes createdAt, and line_2 stays. */
function toCamelName(name) {
  return name.replace(/(?<=.)_([a-z])/g, (_, letter) => letter.toUpperCase());
}

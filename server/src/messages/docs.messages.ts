export const docsMessages = {
  title: 'API of this project',
  answer: 'It worked.',
  error: 'The request failed. The message says why, and errors lists each invalid field.',
  missing: (addresses: string) =>
    `These endpoints are missing from the API docs: ${addresses}. Add documentPath(...) next to the route.`,
  cannotDescribe: (addresses: string) =>
    `The API docs cannot describe a schema of ${addresses}. Specify its type, for example with z.json().meta({ type: 'object' }).`,
} as const;

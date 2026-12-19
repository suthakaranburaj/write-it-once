export const docsMessages = {
  title: 'API of this project',
  answer: 'It worked.',
  error: 'It did not work. The message says why, and errors names each wrong field.',
  missing: (addresses: string) =>
    `These addresses are not in the API docs: ${addresses}. Add documentPath(...) beside the route.`,
  cannotDescribe: (addresses: string) =>
    `The API docs cannot describe a schema of ${addresses}. Say what it is, for example z.json().meta({ type: 'object' }).`,
} as const;

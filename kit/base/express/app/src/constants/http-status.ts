/** The status codes the server answers with. They mean the same for every feature. */
export const HTTP_STATUS = {
  ok: 200,
  created: 201,
  badRequest: 400,
  unauthorized: 401,
  forbidden: 403,
  notFound: 404,
  conflict: 409,
  tooLarge: 413,
  wrongInput: 422,
  tooManyRequests: 429,
  unexpected: 500,
  notReady: 503,
} as const;

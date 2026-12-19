export const serverMessages = {
  wrongSettings: (problems: string) => `Please check these settings in .env: ${problems}`,
  settings: {
    NODE_ENV: 'development, test or production',
    SERVER_HOST: 'an address such as 127.0.0.1',
    SERVER_PORT: 'a number from 1 to 65535',
    DATABASE_URL: 'the address of your database',
    ALLOWED_ORIGINS: 'addresses separated by commas',
    TRUSTED_PROXIES: 'a number from 0 to 5',
    LOG_LEVEL: 'fatal, error, warn, info or debug',
  },
  healthy: 'The server is running.',
  unexpectedError: 'unexpected error',
  requestDone: 'request done',
  requestCancelled: 'request cancelled by the visitor',
  forgottenCase: (value: string) => `The code has no case for ${value}.`,
} as const;

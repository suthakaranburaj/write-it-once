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
  started: (address: string) => `The server runs on ${address}`,
  stopping: 'The server stops and finishes its open requests.',
  crashed: 'An error outside of any request. The server stops, because nobody knows what state it is in.',
  databaseNotClosed: 'The database connection could not be closed.',
  backgroundFailed: 'Work in the background failed.',
  answerNotKept: 'An answer could not be kept for a repeated request.',
  portUsed: (port: number) =>
    `Port ${port} is already used. Stop the other program or change SERVER_PORT in .env.`,
  portRefused: (port: number) =>
    `This computer does not allow port ${port}. Change SERVER_PORT in .env to another number, for example ${port + 10}.`,
  wrongHost: (host: string) => `${host} is not an address of this computer. Change SERVER_HOST in .env to 127.0.0.1.`,
  healthy: 'The server is running.',
  unexpectedError: 'unexpected error',
  requestDone: 'request done',
  requestCancelled: 'request cancelled by the visitor',
  forgottenCase: (value: string) => `The code has no case for ${value}.`,
} as const;

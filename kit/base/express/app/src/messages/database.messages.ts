export const databaseMessages = {
  wrongCursor: 'This cursor is not valid. Please start again at the first page.',
  sortByEmptyField: (field: string) => `Sort by a field that is never empty: ${field}`,
  unknownField: (model: string, field: string) => `The model ${model} has no field ${field}.`,
  cannotRestore: (model: string) =>
    `Rows of ${model} cannot come back. Give the table a deleted_at and set canRestore in its service.`,
  needsReplicaSet:
    'Several changes that belong together (a transaction) need a MongoDB with a replica set. MongoDB Atlas has one. A plain MongoDB on your own computer does not.',
  updated: 'The database is up to date.',
  changeDone: (name: string) => `Old data is changed: ${name}`,
  downloadsTestDatabase:
    'The first run downloads a test database (about 800 MB). To use your Atlas database instead, stop and run: node scripts/start.mjs --test-db',
  connectionLost: 'A connection to the database was lost. The next request opens a new one.',
  cannotConnect: (reason: string) =>
    `Cannot connect to the database. Please check DATABASE_URL in .env. The database says: ${reason}`,
  notReachable: 'The database does not answer.',
  wrongTestDatabase:
    'The name of the test database has to end in _test, because the tests empty it. Check TEST_DATABASE_URL in .env.',
  noTestDatabase: 'TEST_DATABASE_URL in .env is empty. Run: npm run database:test -w server',
  testDatabaseReady: (name: string) =>
    `The test database ${name} is ready, and its address is in .env as TEST_DATABASE_URL.`,
  testDatabaseRefused: (name: string) =>
    `Your database server does not allow a second database here. Make one called ${name} on the website of your database, and put its address into TEST_DATABASE_URL in .env.`,
} as const;

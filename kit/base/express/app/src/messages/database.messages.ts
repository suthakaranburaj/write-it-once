export const databaseMessages = {
  wrongCursor: 'This cursor is not valid. Please start again from the first page.',
  sortByEmptyField: (field: string) => `Sort by a field that is never empty: ${field}`,
  sortByEnum: (field: string) =>
    `Rows cannot be sorted by the enum ${field}. Use it as a filter, and sort by another field.`,
  emptyMatch: 'upsert needs at least one field in match, and a value for each of them.',
  unknownField: (model: string, field: string) => `The model ${model} has no field ${field}.`,
  cannotRestore: (model: string) =>
    `Deleted rows of ${model} cannot be restored. Give the table a deleted_at column and set canRestore in its service.`,
  needsReplicaSet:
    'Transactions need a MongoDB with a replica set. MongoDB Atlas has one. A plain MongoDB on your own computer does not.',
  updated: 'The database is up to date.',
  notUpdated: 'A table is missing. Run: npm run database:update -w server',
  needsAdminRole:
    'Your database user is not allowed to change the validation rules. On the MongoDB Atlas website, give this user the role "Atlas admin" under Database Access.',
  indexRemoved: (collection: string, name: string) =>
    `Removed the index ${name} of ${collection}, because it is not in the model.`,
  changeDone: (name: string) => `Updated old data: ${name}`,
  downloadsTestDatabase:
    'The first run downloads a test database (about 800 MB). To use your Atlas database instead, stop and run: node scripts/start.mjs --test-db',
  connectionLost: 'The connection to the database was lost. The next request opens a new one.',
  cannotConnect: (reason: string) =>
    `Cannot connect to the database. Please check DATABASE_URL in .env. The database says: ${reason}`,
  notReachable: 'The database does not respond.',
  wrongTestDatabase:
    'The name of the test database has to end in _test, because the tests empty it. Check TEST_DATABASE_URL in .env.',
  noTestDatabase: 'TEST_DATABASE_URL in .env is empty. Run: npm run database:test -w server',
  testDatabaseReady: (name: string) =>
    `The test database ${name} is ready, and TEST_DATABASE_URL in .env points to it.`,
  testDatabaseRefused: (name: string) =>
    `Your database server does not allow a second database here. Create one called ${name} on the website of your database provider, and put its connection string into TEST_DATABASE_URL in .env.`,
} as const;

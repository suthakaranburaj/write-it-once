# MongoDB

These rules win over the general ones where they differ, because documents are not tables.

## Design

- Start from the questions that the app asks, and not from tables. Data that is read together lives in one document.
- Put a small, limited list inside the document, such as the tags of a note.
- A list that can grow without end gets its own collection, with the id of its parent. One document can hold at most 16 MB, and a long list makes every read slow.
- A fact may be copied when it is read often and changes rarely. Then one function changes all copies.
- Nothing is deleted together by itself. The service does it, in one transaction.
- The shape is checked twice: in the model, and by the database itself. Then a script or a person can't store something wrong either.
- Every query for a list has an index, and no index is there without a query that uses it.
- Changes of several documents that belong together use a transaction, or a design that keeps them in one document. The second is simpler.

## In a project from the kit

- Each feature has its model beside the service. `server/src/modules/notes/notes.model.ts` shows the pattern: `idField`, `schemaOptions`, the name of the collection, and the indexes.
- Names are the same in the code and in the database: `createdAt`. The API turns them into `created_at`.
- Money is whole cents. `z.int()` in the schema of the API refuses everything else. A time is a `Date`.
- `node scripts/start.mjs` makes the collections, the shape rules and the indexes by itself. Alone, it is `npm run database:update -w server`. It also removes an index that no model has any more.
- A new model is found only when it is imported, so its feature has to be in `server/src/routes.ts`.
- Operators such as `$gte` need `trusted({ ... })` from Mongoose. Everything else is refused, so that no visitor can send one. Never put input from a request into `trusted`.
- Numbers for a chart: `getCountsBy` counts each value, and `getTotalsByDay` adds up each day. Both do it in the database.
- Documents that can come back: a field `deletedAt` with the default `null`, and `canRestore: true` in the options of `createBaseService`. A unique rule then gets `partialFilterExpression: { deletedAt: null }`.

## Changing old documents

A new field in the model doesn't change old documents. When the code needs it there, add one file to `server/src/database/changes/`. The README in that folder shows how. Each file runs once, and it must do no harm when it runs again after a crash.

## Transactions need a replica set

Atlas has one. A plain MongoDB on your own PC doesn't, and then `withTransaction` says so. On Atlas, the user of the database needs the role "Atlas admin", because the shape rules belong to the collection.

# MongoDB

Where these rules differ from the general ones, these win, because documents are not tables.

## Design

- Start from the queries that the app needs, not from tables. Data that is read together lives in one document.
- Put a small, limited list inside the document, such as the tags of a note.
- A list that can grow without limit gets its own collection, with the id of its parent. One document can hold at most 16 MB, and a long list makes every read slow.
- A fact may be duplicated when it is read often and rarely changes. Then one function updates all copies.
- Nothing cascades automatically. The service deletes related documents, in one transaction.
- The structure is validated twice: in the model, and by the database itself, so that a script or a person can't store something wrong either.
- Every query for a list has an index, and no index is there without a query that uses it.
- Changes of several documents that belong together use a transaction, or a design that keeps them in one document. The second is simpler.

## In a project from the kit

- Each feature has its model next to the service. `server/src/modules/notes/notes.model.ts` shows the pattern: `idField`, `schemaOptions`, the name of the collection, and the indexes.
- Names are the same in the code and in the database: `createdAt`. The API turns them into `created_at`.
- Money is whole cents. `z.int()` in the schema of the API refuses everything else. A time is a `Date`.
- `node scripts/start.mjs` creates the collections, the validation rules and the indexes automatically. To run only this step, use `npm run database:update -w server`. It also removes an index that is no longer in any model.
- A new model is only found once it is imported, so its feature has to be in `server/src/routes.ts`.
- Operators such as `$gte` need `trusted({ ... })` from Mongoose. Without it they are rejected, so that no visitor can send one. Never put request input into `trusted`.
- Numbers for a chart: `getCountsBy` counts each value, and `getTotalsByDay` adds up each day. Both do it in the database.
- Documents that can be restored: a field `deletedAt` with the default `null`, and `canRestore: true` in the options of `createBaseService`. A unique index then gets `partialFilterExpression: { deletedAt: null }`.

## Changing old documents

A new field in the model doesn't change old documents. When the code needs it there, add a file to `server/src/database/changes/`. The README in that folder shows how. Each file runs once, and it must be safe to run again after a crash.

## Transactions need a replica set

Atlas has one. A plain MongoDB on your own machine doesn't, and then `withTransaction` says so. On Atlas, the database user needs the role "Atlas admin", because the validation rules belong to the collection.

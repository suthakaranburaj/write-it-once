# PostgreSQL and SQLite

## In a project from the kit

The tables are in `server/prisma/schema.prisma`, with Prisma. `Note` shows the pattern: names in the code are in camelCase, and `@map` gives them their snake_case name in the database.

| What | With PostgreSQL | With SQLite |
|---|---|---|
| Id | `String @id @db.Uuid`. The service makes it with `newId` | `String @id` |
| Time | `DateTime @db.Timestamptz(3)` | `DateTime` |
| Money | `Int` for whole cents, up to 21 million | The same |
| Long and short text | `String`, and `@db.VarChar(200)` for a limit | `String`. The limit is only in the schema of the API |
| Steps | `enum` | `enum`, stored as text |
| Link | `noteId String @map("note_id") @db.Uuid`, a `@relation` with `onDelete`, and `@@index([noteId])` | The same without `@db.Uuid` |

- `onDelete` is `Restrict` (refuse), `SetNull` (empty the link) or `Cascade` (delete together). Always write it, because the default is easy to misread.
- The index of a list ends with the id: `@@index([createdAt, id])`.
- Larger amounts need `BigInt`. JSON can't hold one, so the service turns it into a number before it answers. Without that, each answer fails.
- A question that `createBaseService` can't answer, such as a join, uses `getDatabase()` inside of the service. Then it takes part in a running transaction by itself.
- Numbers for a chart: `getCountsBy` counts each value, and `getTotalsByDay` adds up each day. Both do it in the database.
- Rows that can come back: a field `deletedAt` and `canRestore: true` in the options of `createBaseService`. It then hides the deleted ones by itself.

## Making a migration

1. Change `server/prisma/schema.prisma`.
2. Run `npm run database:change -w server -- --name add_due_date --create-only`. It writes the SQL into `server/prisma/migrations/` and doesn't run it yet.
3. Read the new `migration.sql`. Look for `DROP`, and for rules that get lost (see below).
4. Run `npm run database:update -w server`. It runs the SQL and makes the new types.

**It stops with "non-interactive"?** Then the change can lose data or fail on old rows, and Prisma wants a person to decide. Tell the user what can happen and wait for a yes. Then write the migration yourself:

1. Make a folder in `server/prisma/migrations/` with the time and a name, such as `20260131120000_unique_title`.
2. Run `npx prisma migrate diff --from-config-datasource --to-schema prisma/schema.prisma --script` in the folder `server/`. Put the SQL that it prints into a file `migration.sql` in the new folder, and add what the old rows need.
3. Run `npm run database:update -w server`.

## Rules that Prisma has no words for

A unique rule for only some rows, and a check such as "above zero", are written into `migration.sql` by hand, between step 2 and step 4 above. A check goes into the `CREATE TABLE` part, because SQLite can't add one later.

```sql
-- The name has to be unique only among the rows that are not deleted.
CREATE UNIQUE INDEX "tasks_name_key" ON "tasks"("name") WHERE "deleted_at" IS NULL;
```

With SQLite, a later change often makes the table again ("RedefineTables") and **loses these rules without a word**. So write them in again each time, before you run it.

## "Drift detected" or "reset"

Never agree to a reset: it deletes all data. Somebody changed the database by hand, or an old migration file was changed. Say so, and ask.

## SQLite

- It is one file. Copy it before a risky change, while the project is stopped.
- Only one request writes at a time. That is enough for a demo and not for many people who write at once.
- A migration often makes a new table and copies the rows into it. That is normal.

## From SQLite to PostgreSQL

The migrations of SQLite don't run on PostgreSQL, so they have to be written again:

1. Commit everything in the old project, and keep its folder until the end.
2. Put a fresh copy of the kit into another folder. Run its setup with the same answers, but with PostgreSQL.
3. Replace the folder `.git` in the new project with a copy of the old one. The history moves with it, and `git status` lists every file that differs.
4. Bring back what is yours with `git restore` and the path. Keep the new version of what belongs to the database: `server/prisma/`, `server/prisma.config.ts`, `server/src/database/`, `server/scripts/create-test-database.ts`, `server/tests/support/empty-database.ts`, `kit.config.json`, `.env.example` and each `package.json`. `README.md` and `AGENTS.md` name the database, so add only your own lines to the new ones.
5. Install the packages again that you had added. `git diff` with the path of a `package.json` shows them.
6. Copy your tables into `server/prisma/schema.prisma`, with the types of the column "With PostgreSQL" above. Then make a migration as above, with the name `start`.
7. Run `node scripts/check.mjs`. Old data has to be copied by a small script, or made again with `node scripts/start.mjs --seed`.

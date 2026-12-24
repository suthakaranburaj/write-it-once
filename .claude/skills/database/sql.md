# PostgreSQL and SQLite

## In a project from the kit

The tables are in `server/prisma/schema.prisma`, with Prisma. `Note` shows the pattern: names in the code are in camelCase, and `@map` gives them their snake_case name in the database.

| What | With PostgreSQL | With SQLite |
|---|---|---|
| Id | `String @id @db.Uuid`. The service creates it with `newId` | `String @id` |
| Time | `DateTime @db.Timestamptz(3)` | `DateTime` |
| Money | `Int` for whole cents, up to 21 million | The same |
| Long and short text | `String`, and `@db.VarChar(200)` for a limit | `String`. The limit is only in the schema of the API |
| Steps | `enum` | `enum`, stored as text |
| Link | `noteId String @map("note_id") @db.Uuid`, a `@relation` with `onDelete`, and `@@index([noteId])` | The same without `@db.Uuid` |

- `onDelete` is `Restrict` (refuse), `SetNull` (empty the link) or `Cascade` (delete together). Always write it, because the default is easy to misread.
- The index of a list ends with the id: `@@index([createdAt, id])`.
- Larger amounts need `BigInt`. JSON can't hold one, so the service converts it to a number before it responds. Without that, every response fails.
- A query that `createBaseService` doesn't cover, such as a join, uses `getDatabase()` inside the service. It then takes part in a running transaction automatically.
- Numbers for a chart: `getCountsBy` counts each value, and `getTotalsByDay` adds up each day. Both do it in the database.
- Rows that can be restored: a field `deletedAt` and `canRestore: true` in the options of `createBaseService`. It then hides the deleted ones automatically.

## Creating a migration

1. Change `server/prisma/schema.prisma`.
2. Run `npm run database:change -w server -- --name add_due_date --create-only`. It writes the SQL to `server/prisma/migrations/` without running it.
3. Read the new `migration.sql`. Look for `DROP`, and for rules that get lost (see below).
4. Run `npm run database:update -w server`. It runs the SQL and generates the new types.

**If it stops with "non-interactive"**, the change can lose data or fail on old rows, and Prisma wants a person to decide. Tell the user what can happen and wait for a yes. Then write the migration yourself:

1. Create a folder in `server/prisma/migrations/` named with the time and a title, such as `20260131120000_unique_title`.
2. Run `npx prisma migrate diff --from-config-datasource --to-schema prisma/schema.prisma --script` in the folder `server/`. Save the SQL that it prints as `migration.sql` in the new folder, and add what the old rows need.
3. Run `npm run database:update -w server`.

## Rules that Prisma can't express

A unique constraint for only some rows, and a check such as "above zero", are written into `migration.sql` by hand, between step 2 and step 4 above. A check goes into the `CREATE TABLE` part, because SQLite can't add one later.

```sql
-- The name has to be unique only among the rows that are not deleted.
CREATE UNIQUE INDEX "tasks_name_key" ON "tasks"("name") WHERE "deleted_at" IS NULL;
```

With SQLite, a later change often recreates the table ("RedefineTables") and **silently drops these rules**. Add them again each time, before you run it.

## "Drift detected" or "reset"

Never agree to a reset: it deletes all data. Either somebody changed the database by hand, or an old migration file was edited. Say so, and ask.

## SQLite

- It is one file. Copy it before a risky change, while the project is stopped.
- Only one request writes at a time. That is enough for a demo, but not for many people writing at once.
- A migration often creates a new table and copies the rows into it. That is normal.

## From SQLite to PostgreSQL

SQLite migrations don't run on PostgreSQL, so they have to be written again:

1. Commit everything in the old project, and keep its folder until the end.
2. Put a fresh copy of the kit into another folder. Run its setup with the same answers, but with PostgreSQL.
3. Replace the folder `.git` in the new project with a copy of the old one. The history moves with it, and `git status` lists every file that differs.
4. Bring back what is yours with `git restore` and the path. Keep the new version of what belongs to the database: `server/prisma/`, `server/prisma.config.ts`, `server/src/database/`, `server/scripts/create-test-database.ts`, `server/tests/support/empty-database.ts`, `kit.config.json`, `.env.example` and each `package.json`. `README.md` and `AGENTS.md` name the database, so add only your own lines to the new ones.
5. Reinstall the packages that you had added. `git diff` with the path of a `package.json` shows them.
6. Copy your tables into `server/prisma/schema.prisma`, with the types from the column "With PostgreSQL" above. Then create a migration as above, with the name `start`.
7. Run `node scripts/check.mjs`. Old data has to be copied with a small script, or created again with `node scripts/start.mjs --seed`.

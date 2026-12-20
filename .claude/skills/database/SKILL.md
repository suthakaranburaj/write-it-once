---
name: database
description: "Read this before you change a table, collection, index, query or migration. How to design links, deletes, times and money, and how to change a design that already holds data."
---

# Database

Beside this file there is one for SQL databases, one for MongoDB, or both. Open the one that is here and fits: it has the commands, and for MongoDB what is different there. Roles, notifications or an activity log are in `larger-designs.md`. Open it only when the project needs one of them.

## Design the table first

- Write down the questions that the app has to answer, such as "which notes are due this week?". Every column answers one of them. A column that answers none only has to be kept right.
- Store one fact once. A copy becomes wrong the first time somebody changes only one of the two.
- Link rows by id, and never by a matching name or email, because both can change. The column is called after the thing: `<thing>_id`. It has an index.
- Many-to-many is a table of its own with two links, and a unique rule over both.
- Store emails in small letters. Otherwise the same person has two accounts.
- Use JSON only for something that is read and written as a whole, such as settings. Nobody can link to a part of it or check it.
- `status` is for things with steps, such as pending, paid and shipped. Make it a fixed list of values.
- Every table has `created_at` and `updated_at`. `created_by` and `updated_by` come only when the project has users, and more than one of them can change a row.

## Times and money

- Store a time in UTC with its time zone, and turn it into local time only when it is shown.
- A day without a time, such as a birthday, is a date and not a time. A time would move it to another day in other countries.
- Money is never a number with a decimal point in the database, because `0.1 + 0.2` is not `0.3`. Store whole cents, or the exact decimal type.

## Rules belong into the database

- What must be unique gets a unique rule in the database. A check in the code alone fails when two requests come at the same moment.
- The same is true for what may not be empty, and for limits such as "the amount is above zero".
- Show the user a clear text when such a rule says no.

## Deleting

- Choose for each link what happens when the parent is deleted: refuse it, empty the link, or delete both. Delete both only when the rows belong to the parent, as the lines of a bill do.
- Really delete by default. Keep a deleted row only when the project can bring it back.
- Then use `deleted_at`, and no second column that says the same. Unique rules count only the rows that are not deleted, and every query leaves the deleted ones out.

## Queries and indexes

- An index fits a list that the project really shows: first the columns that are filtered, then the one that is sorted. Each index makes saving slower, so don't add one for later.
- Never run a query inside a loop. Ask once for all the ids, or let the database join and count.
- Read only the fields that you need, and never a whole table.
- Sort a list by a field that is never empty, and then by the id. Otherwise rows are missing or come twice on the next page.
- A slow query: look first at what the database itself says about it (`EXPLAIN`). Add an index after that and not before.

## Saving

- Changes that belong together are one transaction. Either all of them are saved, or none.
- Don't call another service inside a transaction. It holds the rows until the answer comes.
- A change that depends on the old value, such as a counter, is done by the database itself (`count = count + 1`). Reading first and writing later loses a change when two people do it at once.

## Changing a design that holds data

1. One change for one reason, with a name that says what it does.
2. Add first, and remove in a later release. The old code still runs while the new one starts.
3. A new column that may not be empty needs a value for the old rows. Add it as empty, fill it, and only then forbid empty.
4. Read the SQL or the script before it runs. Look for `DROP` and for everything that can fail on old rows.
5. Ask the user before anything that deletes data, and say what is lost.
6. Never change a migration that has already run somewhere. Add a new one.

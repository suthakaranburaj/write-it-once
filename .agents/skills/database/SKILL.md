---
name: database
description: "Read this before you change a table, collection, index, query or migration. How to design links, deletes, times and money, and how to change a design that already holds data."
---

# Database

Next to this file is one for SQL databases, one for MongoDB, or both. Open the one that is here and fits: it has the commands, and for MongoDB the differences. Roles, notifications and activity logs are covered in `larger-designs.md`. Open it only when the project needs one of them.

## Design the table first

- Write down the questions that the app has to answer, such as "which notes are due this week?". Every column helps answer one of them. A column that answers none is only a burden to keep correct.
- Store each fact once. A copy becomes wrong the first time somebody changes only one of the two.
- Link rows by id, and never by a matching name or email, because both can change. Name the column after the thing, `<thing>_id`, and give it an index.
- A many-to-many relation is a table of its own with two links and a unique constraint over both.
- Store emails in lowercase. Otherwise the same person can have two accounts.
- Use JSON only for something that is read and written as a whole, such as settings. You can't link to a part of it or validate it.
- `status` is for things with steps, such as pending, paid and shipped. Make it a fixed list of values.
- Every table has `created_at` and `updated_at`. Add `created_by` and `updated_by` only when the project has users and more than one of them can change a row.

## Times and money

- Store a time in UTC with its time zone, and convert it to local time only for display.
- A day without a time, such as a birthday, is a date and not a timestamp. A timestamp would shift it to another day in other time zones.
- Money is never a floating-point number in the database, because `0.1 + 0.2` is not `0.3`. Store whole cents, or the exact decimal type.

## Rules belong in the database

- What must be unique gets a unique constraint in the database. A check in the code alone fails when two requests arrive at the same moment.
- The same goes for what may not be empty, and for limits such as "the amount is above zero".
- Show the user a clear message when such a rule rejects something.

## Deleting

- Choose for each link what happens when the parent is deleted: refuse it, empty the link, or delete both. Delete both only when the rows belong to the parent, like the lines of an invoice.
- Really delete by default. Keep a deleted row only when the project can restore it.
- In that case use `deleted_at`, and no second column that says the same. Unique constraints cover only the rows that are not deleted, and every query leaves the deleted ones out.

## Queries and indexes

- An index serves a list that the project really shows: first the columns that are filtered, then the one that is sorted. Each index makes writes slower, so don't add one just in case.
- Never run a query inside a loop. Query once for all the ids, or let the database join and count.
- Read only the fields that you need, and never a whole table.
- Sort a list by a field that is never empty, and then by the id. Otherwise rows are skipped or repeated on the next page.
- For a slow query, first look at what the database itself says about it (`EXPLAIN`). Add an index after that, not before.

## Saving

- Changes that belong together go in one transaction: either all of them are saved, or none.
- Don't call another service inside a transaction. It keeps the rows locked until the response arrives.
- A change that depends on the old value, such as a counter, is done by the database itself (`count = count + 1`). Reading first and writing later loses an update when two people do it at once.

## Changing a design that holds data

1. One change for one reason, with a name that says what it does.
2. Add first, and remove in a later release. The old code is still running while the new one starts.
3. A new column that may not be empty needs a value for the old rows. Add it as empty, fill it, and only then forbid empty.
4. Read the SQL or the script before it runs. Look for `DROP` and for everything that can fail on old rows.
5. Ask the user before anything that deletes data, and say what is lost.
6. Never change a migration that has already run somewhere. Add a new one.

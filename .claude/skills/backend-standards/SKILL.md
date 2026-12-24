---
name: backend-standards
description: "Read this before you change a file in server/. Where code goes, names, messages, API paths, status codes, errors and answers, with good and bad examples. Has the login rules in a separate file."
---

# Server code

`notes` in `server/src/modules/` shows every rule here. If it is gone, look at another feature. `examples.md` has a good and a bad example for each part.

- For a table, a query or a migration, read `database` too.
- Asked for a login, users or roles: read `login.md` first.

## Where code goes

| File | What is in it |
|---|---|
| `notes.types.ts` | One schema for what comes in and one for what goes out, and their types. The input check, the API docs and the types all come from them. |
| `notes.routes.ts` | The paths, and right below each one its docs with `documentPath`. No logic. |
| `notes.controller.ts` | Reads the checked request, calls the service and sends the answer. It never uses the database. |
| `notes.service.ts` | The logic and the database work. It never sees a request or an answer, so that a script or another feature can use it too. |
| `index.ts` | What others may use: the feature itself, and its service when another feature needs it. |
| A helper or middleware file | Only when there is something to put in. It has the name of the feature too. |

- List each new feature in `server/src/routes.ts`, and nowhere else.
- What two features need goes into `server/src/helpers/`. It never knows a feature: the feature passes in what is needed.
- Middleware for every request is in `server/src/middleware/`, and it never knows a feature either.
- An address inside a feature, such as the comments of a note, belongs into the router of that feature. The API docs don't see a router inside a router.

## Paths

- Use plural nouns with hyphens: `/study-notes/:id`. The method says what happens, so no verb is in the path.
- `GET` reads, `POST` creates, `PATCH` changes and `DELETE` deletes. A `GET` never changes anything, because browsers repeat it.
- `/api/v1` is put in front by itself.
- Every list has a limit: take `listOptionsSchema` and answer with `sendList`. Without one, the first big table stops the page.
- Let the user sort and filter only by fields that you list. Sort only by a field that is never empty, otherwise the next page is wrong.

## Answers

- Choose the fields with `toPublic` and the schema. A new column then never leaves the server by accident.
- What is stored about a person is never in an answer that everybody can open, unless the user wants that. The kit has no login. So ask how the right person gets to it: with a command on this computer, or with a secret code that only this person gets.
- Every field is in every answer. An empty one is `null`, and an empty list is `[]`. Then the website needs no extra checks.
- `PATCH` changes only the fields that were sent. A missing field stays as it is, and `null` empties it.
- Free JSON that a user stores goes into a field that ends in `Json`, such as `settingsJson`. In the API it is called `settings_json`, and the names inside stay as the user wrote them.

| Status | When |
|---|---|
| 200 and 201 | Done, and 201 when something new was created |
| 400 | Broken JSON, or an id that can't be one |
| 401 and 403 | Only with a login: not signed in, and signed in but not allowed |
| 404 | It does not exist |
| 409 | It exists already, or it doesn't fit to what is there now |
| 422 | Wrong input. `errors` names every wrong field |
| 429 | Too many requests |
| 500 | A bug. The details are only in the log |

## Errors

- Throw `AppError` for what can be expected, and `mustExist` for a record that may be missing. The user sees this text.
- Everything else is a bug. Don't catch it: it is logged, and the user gets 500 without details.
- Catch only when you can do something useful, such as taking another way. Never hide an error.
- Work that goes on after the answer runs in `runInBackground`. Otherwise nobody sees when it fails, and it can stop the server.
- Put `assertNever` into the last branch of a `switch` over a fixed list. It shows the forgotten case.

## Other services

- Use `fetchJson` with a schema. It has a time limit and checks the answer, because other services change without asking.
- Never open an address that a user typed. The host is fixed in the code, or on a list in the settings. Otherwise a visitor reaches what only your server can reach.
- Let it follow a redirect only when you need it, because a redirect can lead to any address.
- Try again with `retry` only for reading. Otherwise the other side may do the same thing twice.

## Writing

- A name says what a thing is, without short forms: not `data`, `temp` or `result`. A function starts with a verb.
- One function does one job, and returns early when something is wrong.
- No bare true or false as an input. Use named options, so that the call explains itself.
- Every text stands in `server/src/messages/`, and every fixed number, address and limit in `server/src/constants/` or at the top of its file, with a name. Then a change happens in one place.
- A rule of the project, such as a pass mark, has one home in `server/src/constants/`. Every other place gets it from there, also a text and a website. So a text takes the number as a value, and nobody types it in again.
- Before you write a function, search `docs/helpers.md`. A new shared one gets a description and a line with `@words`. Then run `node scripts/helper-list.mjs`.
- To try something out, write a small file that uses `runScript`, like `server/scripts/seed.ts`. Run it in the folder `server/` with `npx tsx scripts/<name>.ts`, and delete it afterwards. Never put several lines behind `tsx -e`: on Windows `npx` cuts them off at the first line break, and the command then waits for ever.
- A new setting goes into `server/src/settings.ts`, its explanation into `server/src/messages/server.messages.ts`, and its name with a comment into `.env.example`. Ask the user to fill in `.env`.
- Write to the log with `logger`, and give values as fields. It hides a password by the name of its field, and can't see one inside of a text.
- A comment says why, and changes together with the code.

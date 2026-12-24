---
name: new-feature
description: "Adds a feature from the database to the frontend's data hooks, in the same pattern as the others. Use when the user asks to add, create or build a module, page, list, form, total or endpoint."
---

# A new feature

Follow the feature `notes`: the same files, names and order. If it is gone, take another feature. If there is none, use the tables "Where code goes" in the standards skills. This needs no other planning.

1. **Read `kit.config.json`.** It names the database, and says whether there is a frontend and whether tests are on.

2. **Ask what the feature stores or shows.** At most three questions, one at a time, each with your own suggestion. Don't ask what the user has already said. Ask about links to other features and about what happens on delete, because both are hard to change later. It stores something about a person, such as a phone number or a proof? Then ask who may see it.

3. **Say in three lines what you will make:** what is stored, which addresses the API gets, what the user sees, and who can see what is stored about people. Build only the addresses that it needs. A page with totals needs one `GET` and no table. Don't add create, change and delete only because `notes` has them.

4. **Search `docs/helpers.md`** for what you need, such as `search`, `total` or `csv`. Don't read the whole file.

5. **Read the standards skill of each part before you write it:**
   - `database` for the table or the collection
   - `backend-standards` for the server
   - With the frontend: `frontend-standards` for the website

6. **Write the server part** in `server/src/modules/<feature>/`, in this order:
   - the types: what comes in, what goes out
   - With PostgreSQL or SQLite: the table in `server/prisma/schema.prisma`, and its migration
   - With MongoDB: the model, like `notes.model.ts`
   - the service, the controller, and the routes with `documentPath` below each one
   - `index.ts`, and one line in `server/src/routes.ts`
   - the texts in `server/src/messages/`, and their line in `server/src/messages/index.ts`

7. **Run `node scripts/api-types.mjs`.** It stops when an address has no docs.
   - With the frontend: it also writes the types for the website. Use them in the API file and the data hooks in `client/src/api/`. Add one line to `client/src/helpers/query-keys.ts`, and the texts to `client/src/messages/`.
   - With the frontend: for a page, ask about its look first, and build it as `frontend-standards` says.

8. **Tests:** with `"tests": true`, open `tests.md` beside this file and write them now. With `"tests": false`, write none, also when another skill asks for them.

9. **Run these, and repair what they find:**
   - `node scripts/helper-list.mjs`, when you made a shared function
   - `npm run format`
   - `node scripts/check.mjs`

10. **Look at it with `run-and-see`.** The checks don't see whether the feature does what the user wanted.

11. **Say in plain words** what you made, what you left out, and which file to read first to understand it. Name each check that you ran, and what is not proven. Then offer to commit this step.

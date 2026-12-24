# Tests for a feature

Only when `kit.config.json` says `"tests": true`. `server/src/modules/notes/notes.test.ts` shows the pattern.

## How a test looks

- Its name says what happens and when: "returns 404 when the note does not exist".
- It prepares, does one thing and checks it. One behaviour for each test.
- Test data comes from a small function such as `createTestNote`. Write one for the new feature in `server/tests/support/`.
- Tests never need each other. Each one starts with an empty database.
- Replace only outside services, with `mockService`. Replacing your own code proves nothing.
- Never wait with a timer. Wait for the thing itself.

## What to test for each address

- It works, and the answer holds only the listed fields. What is stored about a person is in none that everybody can open.
- Wrong input gives 422 and names the field.
- An id that can't be one gives 400.
- Something that does not exist gives 404.
- Something that exists already gives 409, when there is a unique rule.
- What was really saved. Read it again from the database, as `expectSaved` does.
- What the user gets when the database or an outside service fails: 500 without details.

Leave out what the address can't do. A list has no 409.

## The website

- With the frontend: test the data hooks like `notes.hooks.test.tsx`.
- With the frontend: find things on a page the way a person does, by role and label. Test it with data, while loading, empty, and with an error.
- With the frontend: when the feature has a page, add one browser test of its main path to `e2e/`, like `e2e/blank-page.spec.ts`. Run it with `npx playwright test`.

## Is each test worth something?

1. Run only the tests of this feature: `npm test -w server -- notes`, with the name of the feature.
2. Break the code once on purpose, for example take one line out of the service. Each new test that belongs to it has to fail.
3. Put the code back, and run the tests again.

A test that never fails checks nothing. Repair it or delete it. Never make a failing test pass by weakening it: find out first whether the code or the test is wrong, and ask when you are not sure.

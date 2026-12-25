# Tests for a feature

Only when `kit.config.json` says `"tests": true`. To turn tests on, set it to `true`, run `node scripts/start.mjs --test-db`, and write the missing tests.

`server/src/modules/notes/notes.test.ts` shows the pattern.

## How a test looks

- Its name says what happens and when: "returns 404 when the note does not exist".
- It sets up, does one thing and checks the result. One behaviour per test.
- Test data comes from a small function such as `createTestNote`. Write one for the new feature in `server/tests/support/`.
- Tests never depend on each other. Each one starts with an empty database.
- Mock only outside services, with `mockService`. Mocking your own code proves nothing.
- Never wait with a timer. Wait for the thing itself.

## What to test for each endpoint

- It works, and the answer contains only the listed fields. What is stored about a person is in no answer that everybody can open.
- Wrong input gives 422 and names the field.
- An id that can't be one gives 400.
- Something that does not exist gives 404.
- Something that already exists gives 409, if there is a unique constraint.
- What was really saved. Read it back from the database, as `expectSaved` does.
- What the user gets when the database or an outside service fails: 500 without details.

Leave out what the endpoint can't do. A list has no 409.

## The website

- With the frontend: test the data hooks like `notes.hooks.test.tsx`.
- With the frontend: find things on a page the way a person does, by role and label. Test it with data, while loading, empty, and with an error.
- With the frontend: if the feature has a page, add one browser test of its main path to `e2e/`, like `e2e/blank-page.spec.ts`. Run it with `npx playwright test`.

## Is each test worth something?

1. Run only the tests of this feature: `npm test -w server -- notes`, with the name of the feature.
2. Break the code once on purpose, for example by removing one line from the service. Each new test that belongs to it has to fail.
3. Restore the code, and run the tests again.

A test that never fails checks nothing. Fix it or delete it. Never make a failing test pass by weakening it: find out first whether the code or the test is wrong, and ask if you are not sure.

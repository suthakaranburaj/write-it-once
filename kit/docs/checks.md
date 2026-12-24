# Checks

`node scripts/check.mjs` runs everything in this table except Playwright. The tests only run if you have turned them on.

| What is checked                                                                                                                     | Tool                              |
| ----------------------------------------------------------------------------------------------------------------------------------- | --------------------------------- |
| Naming, small functions, swallowed errors, circular imports, database access in controllers, React hooks, labels for screen readers | ESLint                            |
| Types, including list items that may be missing                                                                                     | TypeScript                        |
| Formatting                                                                                                                          | Prettier                          |
| Duplicated code                                                                                                                     | jscpd, SonarJS                    |
| Passwords and keys in files, and `.env` in Git                                                                                      | secretlint and a custom script    |
| Names of settings, and secrets that a browser could read                                                                            | custom script                     |
| Website types that don't match the server                                                                                           | custom script, openapi-typescript |
| Shared functions without a description                                                                                              | custom script                     |
| Commit messages, and tests that were switched off                                                                                   | custom script                     |
| Server and website tests                                                                                                            | Vitest                            |
| The website in a real browser                                                                                                       | Playwright, on GitHub             |

## When they run

- **Before each commit**, Git hooks check the commit message and scan the staged files for secrets and formatting. The rest is left out to keep commits fast.
- **On GitHub**, everything runs for each pull request and after each push to `main`.
- **Any time**, when you or the AI run `node scripts/check.mjs`.

## What they can't tell you

A green check doesn't prove that your project does what you want. Look at it yourself, or ask for `run-and-see`.

Every code rule has a bad example in `kit/bad-examples/`, and a test proves that the rule catches it. Rules that were tried and dropped are listed in `kit/results/left-out-rules.md`, with the reason.

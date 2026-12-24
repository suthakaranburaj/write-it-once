# Rules that were tried and left out

These were candidates for the table in `kit/docs/checks.md`. Each one was tried on the kit's own code first.

| Rule                                                                                                          | Why it is left out                                                                                                  | What covers it instead                                                       |
| ------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------- |
| `security/detect-unsafe-regex`                                                                                | On 2026-12-20 it reported 5 patterns in the base, and none of them can hang. It flags every `(...)?` around a `+`.  | `sonarjs/slow-regex`: it found the same bad examples and nothing in the base |
| `@typescript-eslint/no-unsafe-class-instance-assignment`                                                      | It reports every field of a Mongoose schema and every date that is saved: 10 false alarms in the base with MongoDB. | TypeScript itself                                                            |
| The rest of `eslint-plugin-security` (such as `detect-object-injection` and `detect-non-literal-fs-filename`) | They report nearly every `list[index]` and every file name in a variable.                                           | The other rules of the table                                                 |

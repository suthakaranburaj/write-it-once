# Rules that were tried and left out

For the table in the README. Each one was tried on the code of the kit first.

| Rule                                                                                                          | Why it is left out                                                                                                        | What does the job instead                                                    |
| ------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------- |
| `security/detect-unsafe-regex`                                                                                | On 2026-12-20 it found 5 text patterns in the base, and none of them can hang. It counts every `(...)?` around a `+`.     | `sonarjs/slow-regex`: it found the same bad examples and nothing in the base |
| `@typescript-eslint/no-unsafe-class-instance-assignment`                                                      | It takes every field of a Mongoose schema for a mistake, and every date that is saved: 10 times in the base with MongoDB. | TypeScript itself                                                            |
| The rest of `eslint-plugin-security` (such as `detect-object-injection` and `detect-non-literal-fs-filename`) | They report nearly every `list[index]` and every file name in a variable.                                                 | The other rules of the table                                                 |

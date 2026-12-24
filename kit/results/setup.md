# Setup trials

Each case is a fresh copy of the kit in a folder with a space and an ü in its name. It runs the setup with all packages, creates the test database, runs all checks and makes a first commit with the Git hooks on. Case 5 also runs the browser test. Run one with `node kit/test-setup.mjs --case <number>`.

| Case | Database                                                  | Website | Tests | Windows 11, Node.js 26.15, npm 11.21 | The same with npm 12.2.3 |
| ---- | --------------------------------------------------------- | ------- | ----- | ------------------------------------ | ------------------------ |
| 1    | PostgreSQL                                                | yes     | yes   | passed                               | passed                   |
| 2    | PostgreSQL                                                | yes     | no    | passed                               |                          |
| 3    | PostgreSQL                                                | no      | yes   | passed                               |                          |
| 4    | PostgreSQL                                                | no      | no    | passed                               |                          |
| 5    | SQLite                                                    | yes     | yes   | passed                               |                          |
| 6    | SQLite                                                    | yes     | no    | passed                               | passed                   |
| 7    | SQLite                                                    | no      | yes   | passed                               |                          |
| 8    | SQLite                                                    | no      | no    | passed                               |                          |
| 9    | MongoDB                                                   | yes     | yes   | passed                               |                          |
| 10   | MongoDB                                                   | yes     | no    | passed                               |                          |
| 11   | MongoDB                                                   | no      | yes   | passed                               |                          |
| 12   | MongoDB                                                   | no      | no    | passed                               |                          |
| 13   | SQLite, with the rules for machine learning and a licence | yes     | yes   | passed                               | passed                   |

All of them on 2026-12-20. PostgreSQL and MongoDB ran on the same machine. All 13 ran and passed a second time that day, after the last fixes to the scripts.

The `npx` lines for the packs were tried on the same day, each one in an empty folder, and all of them installed their skills there.

## On GitHub

The same day on GitHub Actions, with Node.js 26 unless stated otherwise:

| Where   | What                                                                      | Result                                          |
| ------- | ------------------------------------------------------------------------- | ----------------------------------------------- |
| Linux   | All 13 cases                                                              | passed                                          |
| Linux   | Case 5 with Node.js 22.20.0 and with 24                                   | passed                                          |
| Linux   | Setup with Node.js 20 and with 23                                         | stopped with one line that says what to install |
| Linux   | The kit's own tests, known vulnerabilities in packages, the pack commands | passed                                          |
| Windows | Case 5                                                                    | passed                                          |
| Mac     | Case 5                                                                    | passed                                          |

The first run there found a real bug: when the server crashed while the machine was busy, the line with the reason could get lost. It is fixed and has a test.

"Use this template" was tried with a private copy: the copy starts with one commit, setup works in it, and after the first push GitHub runs the project's own check and not the one of the kit.

## Clone, type `setup`, go (2026-12-24)

Since then, a clone is a finished project and setup asks two questions. Measured on the Windows laptop of the table above:

| What                                                          | Before                               | Now                                   |
| ------------------------------------------------------------- | ------------------------------------ | ------------------------------------- |
| A commit with one file                                        | 5 s, and 102 s once after a break    | 1.1 s                                 |
| A commit with five files                                      |                                      | 1.3 s                                 |
| The first commit of a new project, with several hundred files |                                      | 2.8 s                                 |
| Questions of setup                                            | 4                                    | 2, and a plan to confirm              |
| `npm ci`, while the user answers                              | 6.6 min for all installs, after them | 2 to 3 min                            |
| The setup script itself                                       |                                      | 15 s, with another database 19 s more |

- Case 12 now installs and starts the ready project first, and then runs setup with other choices: passed. The first attempt failed the kit's own lint rule, because a function had grown too long.
- **Antigravity on Windows ends every process that a command leaves behind.** The app that `start.mjs --background` had started was gone after 3 seconds, while the AI said that it was running. As a background command of the AI tool itself, it stays. The skills now say so.
- In Antigravity, with the real clone from GitHub: from typing `setup` to the running app it took 4 min 25 s, including the answers and the confirmation. `npm ci` took 3 min 8 s of that, and most of it ran while the questions were open. With both packs: 5 min 23 s.
- In Antigravity 1.6.4 with Gemini Helium (High), a small job test app and one more feature were then built in the new project. The feature took about 20 minutes with the Superpowers pack and ended with seven commits. The checks stopped it three times for copied code, and at the end all 16 passed.
- Antigravity's sandbox locks `.git`, so the first `git add` failed there and ran again outside it. The setup skill and the project's `AGENTS.md` now mention it.
- On Linux, `next dev` creates an empty folder `client/cache`. Setup without a website left it there, and then the lint check crashed. Only case 12 on GitHub revealed it. Now `client/` is removed when no file is left in it.
- The start page was empty after setup, and an empty page looks broken. Now it shows the project's name and the next step.
- Antigravity once mistook a sentence in the setup skill for a prompt injection, but went on anyway. The sentence now says what its rules are for.

Not tried yet: the free databases of Neon and MongoDB Atlas.

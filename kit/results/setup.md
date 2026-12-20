# Setup, tried for real

Each case is a fresh copy of the kit in a folder with a space and an ü in its name. It runs the setup with all packages, makes the test database, runs all checks and saves a first commit with the Git checks on. Case 5 also runs the browser test. Run one with `node kit/test-setup.mjs --case <number>`.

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

All of them on 2026-12-20. PostgreSQL ran on the same computer, and so did MongoDB. All 13 ran and passed a second time on that day, after the last corrections of the scripts.

The `npx` lines for the packs were tried on the same day, each one in an empty folder: all of them put their skills there.

Not tried yet: Linux and a Mac, Node.js 22 and 24, the free databases of Neon and MongoDB Atlas, and "Use this template" on GitHub.

# Contributing

Bug reports are the most useful contribution. For anything larger than a small fix, open an issue before you write the code. I maintain the kit alone, so no answer is promised.

## Edit the source, not the copy

A fresh clone is a finished project, so many files in the main folder are generated. Change them at their source, then run the command:

| To change                                       | Edit                 | Then run                         |
| ----------------------------------------------- | -------------------- | -------------------------------- |
| Server, website, configuration files            | `kit/base/`          | `node kit/update-ready.mjs`      |
| Skills and reviewers for each AI tool           | `.agents/`           | `node scripts/sync-ai-files.mjs` |
| The list of skill packs                         | `kit/lib/packs.json` | `node kit/update-readme.mjs`     |
| Setup, the scripts, the kit's own documentation | the files themselves | nothing                          |

`README.md` and `AGENTS.md` in the main folder belong to the kit. A project gets its own from the templates in `kit/base/root/`. Setup deletes `kit/`, which is why this documentation lives here and not in `docs/`.

## Try and test a change

```bash
npm ci --prefix kit
node kit/try.mjs sqlite --frontend
node --test kit/tests/skills.test.mjs
npm test --prefix kit
```

`kit/try.mjs` assembles a project in `.try/`, which Git ignores. The full test run needs an internet connection and takes a while, because it installs projects, starts a local PostgreSQL and downloads a MongoDB. To run the real setup with one of 13 combinations of choices, use `node kit/test-setup.mjs --case 5`. GitHub runs all of them after each push, and that is what the badge in the README shows.

Commit messages follow [Conventional Commits](https://www.conventionalcommits.org), such as `fix: keep the settings when setup runs twice`.

A claim in the documentation needs a test or a note in `kit/results/` behind it.

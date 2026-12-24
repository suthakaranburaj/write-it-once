# write-it-once

[![kit](https://github.com/suthakaranburaj/write-it-once/actions/workflows/kit.yml/badge.svg)](https://github.com/suthakaranburaj/write-it-once/actions/workflows/kit.yml)

A start for student projects that are built with an AI coding tool. It brings a server, a website base, tested helpers and short rules for the AI. Scripts check the code, so a rule that the AI forgot shows up.

The badge shows the last check: setup ran with all choices, and each new project passed its own checks.

## Start here

1. **Install Node.js** from https://nodejs.org, version 22.20 or newer (not 23 or 25), and Git from https://git-scm.com.
   No admin rights on Windows? Take the "Standalone Binary (.zip)" of Node.js and unpack it in your own folder, such as `C:\Users\you\node`. Then search in the Start menu for "environment variables for your account", open `Path` there and add this folder. Git has a "Portable" version that needs no rights either.
2. **Clone it**, with the name of your project at the end, into a folder without `&` or `%` in its path:

   ```bash
   git clone https://github.com/suthakaranburaj/write-it-once.git my-app
   ```

3. **Open the folder in your AI tool.**
4. **Type `setup`.** The AI asks what you are building and which database you want. Everything else has a good default, which you can change in the plan that it shows. It installs the packages while you answer, and then your app runs. Your project gets a Git history of its own.

"Use this template" on GitHub and the ZIP file work too.

Without an AI tool, run `node kit/setup.mjs` and then `node scripts/start.mjs`. Other choices are options, such as `node kit/setup.mjs --database mongodb --frontend no --tests yes`.

### The free path

Everything here can be had for nothing: Antigravity or OpenCode with one of their free models, Node.js, Git, GitHub and SQLite. Neon has a free plan for PostgreSQL, and MongoDB Atlas one for MongoDB. Claude's free plan doesn't include Claude Code.

Free models have a limit, and it can stop you in the middle of a feature. So save each finished step with a commit. Then another model or tool can go on from there.

## What you get

- **A server** with Express and TypeScript, on PostgreSQL, SQLite or MongoDB. Only Express for now. It has one small feature, `notes`, as the pattern for yours.
- **A base for a website** with Next.js, if you want it: data hooks, forms, messages and tests. It has no pages and no design, because these are yours.
- **Helpers** for the things that every project needs: lists with pages, filters and search, CSV files, money, times, a guard against double clicks and more. All are in `docs/helpers.md`, and the AI searches there before it writes something new.
- **Skills**: short instructions that the AI opens when it needs them, such as `new-feature`, `run-and-see` (it uses your project in a browser and looks at it), `check-my-work`, `project-report` and `quiz-me` (questions for your viva).
- **Two reviewers**, `code-reviewer` and `security-checker`. They only read, and they start only when you say yes.
- **One command for everything:** `node scripts/start.mjs` starts the project, and `node scripts/check.mjs` checks it.

## What is checked by a tool

`node scripts/check.mjs` runs all of these except the last one. Before each commit, only its message, passwords in its files and their format are checked, so that a commit stays quick. GitHub runs all of them for each pull request and after each push to `main`.

| What                                                                                                                          | Checked by                            |
| ----------------------------------------------------------------------------------------------------------------------------- | ------------------------------------- |
| Names, small functions, no swallowed errors, no import circles, no database in a controller, hooks, labels for screen readers | ESLint                                |
| Types, also for list items that may be missing                                                                                | TypeScript                            |
| Format                                                                                                                        | Prettier                              |
| Code that is there twice                                                                                                      | jscpd, SonarJS                        |
| Passwords and keys in files, and `.env` in Git                                                                                | secretlint and an own script          |
| Names of settings, and secrets that a browser could read                                                                      | an own script                         |
| Types of the website that don't fit the server                                                                                | an own script with openapi-typescript |
| Shared functions without a description                                                                                        | an own script                         |
| Commit messages, and tests that were switched off                                                                             | an own script                         |
| Server and website, if you want tests                                                                                         | Vitest                                |
| The website in a real browser, on GitHub                                                                                      | Playwright                            |

Each code rule has a bad example in `kit/bad-examples/`, and a test proves that the rule finds it. Rules that were tried and left out are in `kit/results/left-out-rules.md`.

A green check doesn't prove that your project does what you want. Look at it yourself, or ask for `run-and-see`.

## Add a feature

Say it in your own words: "Add study groups with a name, a subject and the time of the meeting." The AI opens `new-feature` and makes the table, the server part, the data hooks and, if you want them, the tests. Then say "check my work".

## Which AI tools were tested

The kit has files for four tools. This table says what was tried, where and when. Each entry is one or two runs on Windows, so only a hint, and free models change often. What happened in each run is in `kit/results/`.

| Tool                             | Where        | Version and model                                      | Setup             | A new feature     | Standards open by themselves | `run-and-see`     | Reviewers can't change files |
| -------------------------------- | ------------ | ------------------------------------------------------ | ----------------- | ----------------- | ---------------------------- | ----------------- | ---------------------------- |
| Claude Code                      | command line | 2.1.353, Claude Opus 5.5                               | works, 2026-12-20 | works, 2026-12-20 | works, 2026-12-20            | works, 2026-12-20 | works, 2026-12-20            |
| OpenCode                         | command line | 2.6.4, big-pickle and subq-savant-1.4-free (both free) | works, 2026-12-20 | works, 2026-12-20 | works, 2026-12-20            | works, 2026-12-20 | works, 2026-12-20            |
| OpenCode                         | desktop app  | -                                                      | not tested        | not tested        | not tested                   | not tested        | not tested                   |
| Antigravity                      | IDE          | -                                                      | not tested        | not tested        | not tested                   | not tested        | not tested                   |
| Grok Build (the former Cursor)   | desktop app  | -                                                      | not tested        | not tested        | not tested                   | not tested        | not tested                   |
| Codex, GitHub Copilot and others | -            | -                                                      | not tested        | not tested        | not tested                   | not tested        | not tested                   |

GitHub runs setup and all checks on Linux, Windows and a Mac. Nobody has tried the AI tools on a Mac.

### What it costs at the start of a chat

A real measurement in Claude Code: about 1,900 tokens. This is a project with the kit against an empty folder, with `/context` in version 2.1.353 on 2026-12-20. Other tools can need more or less. Both skill packs below together add about 4,200 tokens there.

A check stops the kit's rules and the names of its skills from growing over 2,000 tokens, counted with 4 letters as one token.

## Skills for a project that you already have

These install only skills, into the folder that you are in. The label says what they need. Tried on 2026-12-20 in a small Python project, one run each: `quiz-me`, `handoff`, `project-report` and `ml-standards`. The others were not tested outside of the kit.

- **Any project**, also in Python or Java or a notebook:

  ```bash
  npx skills@1.11.0 add suthakaranburaj/write-it-once --skill quiz-me handoff project-report check-my-work database ml-standards --copy
  ```

- **A project with a web page:**

  ```bash
  npx skills@1.11.0 add suthakaranburaj/write-it-once --skill run-and-see --copy
  ```

- **Only a project with the same parts as this kit** (Express, Next.js):

  ```bash
  npx skills@1.11.0 add suthakaranburaj/write-it-once --skill new-feature backend-standards frontend-standards --copy
  ```

`setup` needs a fresh copy of the kit. It can't change a project that is already there.

## Skill packs

superpowers and ponytail are the two packs that setup adds, if you say yes and your AI tool doesn't have them yet. The official skills below them are yours to add. All of them are made by other people, and the kit works without them. The numbers say how much each one adds to the start of a chat. The first two were measured in OpenCode on 2026-12-20, and in Claude Code both together add about 4,200 tokens. The others are estimates from their files.

What they changed, in one test with Claude Code (so only a hint): with both packs the same five features took about a third less time and code, and less was built on the page. Other tests ran on that computer at the same time, so the times are rough. Most of the official skills changed nothing, because the AI opened the skills of the kit instead. All numbers are in `kit/results/packs.md` and `kit/results/official-skills.md`.

<!-- packs -->

- superpowers: plans bigger work before it builds, looks for the real cause of a bug, and writes the test first. About 2,900 tokens.
- ponytail: writes less code, and reviews a change or a whole project for code that nobody needs. About 2,100 tokens.
- vercel-react-best-practices: fast pages with React and Next.js. About 90 tokens.
- web-design-guidelines: a check of your pages against a list of rules. About 60 tokens.
- playwright-cli: every command for the browser that run-and-see uses. About 55 tokens.
- supabase-postgres-best-practices: help with slow queries in PostgreSQL. About 220 tokens.
- mongodb-schema-design: how to shape documents in MongoDB. About 150 tokens.
- prisma-client-api: every command of the Prisma client, for version 7. About 85 tokens.

For each AI tool, the two packs:

- Claude Code: `/plugin install superpowers@claude-plugins-official`, then `/plugin marketplace add DietrichGebert/ponytail`, then `/plugin install ponytail@ponytail`. Lines that start with / go into the chat, each as a message of its own.
- Grok Build (the former Cursor): `/add-plugin superpowers`, then `npx skills@1.11.0 add DietrichGebert/ponytail@v5.4.0 --skill "*" --agent cursor --copy -y`
- OpenCode: `"plugin": ["superpowers@git+https://github.com/obra/superpowers.git#v7.1.0", "@dietrichgebert/ponytail@5.4.0"]` goes into `opencode.jsonc`, inside the outer { }. In OpenCode 2 the word is `plugins`.
- Antigravity: `npx skills@1.11.0 add obra/superpowers@v7.1.0 --skill "*" --agent antigravity --copy -y`, then `npx skills@1.11.0 add DietrichGebert/ponytail@v5.4.0 --skill "*" --agent antigravity --copy -y`

The official skills, with `claude-code`, `cursor`, `opencode`, `antigravity` for `<tool>`:

```text
npx skills@1.11.0 add vercel-labs/agent-skills@18e8440f8e9eebe072fe1617bf19af957e942a97 --skill vercel-react-best-practices --agent <tool> --copy -y
npx skills@1.11.0 add vercel-labs/agent-skills@18e8440f8e9eebe072fe1617bf19af957e942a97 --skill web-design-guidelines --agent <tool> --copy -y
npx skills@1.11.0 add microsoft/playwright-cli@d699ce8a1bab86b75e25caf3c465b821b1ca24a1 --skill playwright-cli --agent <tool> --copy -y
npx skills@1.11.0 add supabase/agent-skills@c9be0e931b7930f7d02126d04774d904c381e7d7 --skill supabase-postgres-best-practices --agent <tool> --copy -y
npx skills@1.11.0 add mongodb/agent-skills@8ac2ad547e92e29c2c4e4ceb692088a214e14967 --skill mongodb-schema-design --agent <tool> --copy -y
npx skills@1.11.0 add prisma/skills@76973cd0a86111a590b20fa3a2f7549b2eba0988 --skill prisma-client-api --agent <tool> --copy -y
```

`npx skills` sends anonymous usage numbers. To stop that, run this first: `$env:DISABLE_TELEMETRY = 1` in PowerShell, or `export DISABLE_TELEMETRY=1` in another terminal.

<!-- /packs -->

- The plugin commands of Claude Code and Grok Build install for your whole computer, or ask you where. The lines with `npx` and the line for OpenCode are only for this project.
- A pack shows up twice? Then it is there as a plugin and as files. Remove one: `/plugin remove ponytail` takes the plugin away, and `npx skills@1.11.0 remove` shows a list in which you choose the files.
- ponytail's own page says that you can copy its `AGENTS.md` into a project. Don't do it here, because it would replace the rules of your project.
- Never install skills from a collection that you don't know. They can make the AI do harm.

## Checked against OWASP Top 10:2025

This is a list of the most common risks and no standard, so nobody can "pass" it.

| Risk                           | What the kit does                                                                                                                        | Left to you                             |
| ------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------- |
| A01 Broken access control      | The kit has no login, so nothing in it is private. It has rules for adding one. The server never fetches an address that a visitor typed | Login, and who may see what             |
| A02 Security misconfiguration  | Security headers, a list of websites that may call the server, settings checked at the start                                             | The settings of the place where it runs |
| A03 Software supply chain      | A lock file, weekly updates from Dependabot, `npm audit`, skills only from official sources with a fixed version                         | Reading the updates                     |
| A04 Cryptographic failures     | Safe random values, no secrets in code                                                                                                   | Secret data of your project             |
| A05 Injection                  | Every input is checked, no SQL from text, no raw HTML, no MongoDB operators from a request                                               | Your own SQL                            |
| A06 Insecure design            | Short notes about decisions                                                                                                              | Thinking about misuse                   |
| A07 Authentication failures    | No login. Rules for adding one                                                                                                           | Login                                   |
| A08 Software or data integrity | A lock file, checks on GitHub                                                                                                            | Protecting the main branch              |
| A09 Logging and alerting       | A log with a number for each request, without secrets                                                                                    | Alerts when something breaks            |
| A10 Mishandled errors          | One place that handles errors, time limits, a clean restart after a crash, tests with wrong input                                        | Your own special cases                  |

## What leaves your computer

- Your AI tool sends what it reads to its maker. Some free models keep it or learn from it, so read the terms of your model.
- `.env` holds your passwords. The kit tells Claude Code and OpenCode not to read it. This is a strong hint and no protection, because a script can still read the file. For Antigravity and Grok Build, the rule is only a sentence in `AGENTS.md`.
- `npx skills` sends anonymous usage numbers. Set `DISABLE_TELEMETRY` to 1 to stop that.
- The kit itself sends nothing. It switches off the usage numbers of Next.js and Scarf. The command line of Prisma sends some too, and the setting `CHECKPOINT_DISABLE` with the value 1 stops that.

## Good to know

- PowerShell says that running scripts is disabled on this system? That is how Windows comes. Write `npm.cmd` instead of `npm` and `npx.cmd` instead of `npx`, or use the Command Prompt.
- npm says that ESLint 9 is old. That is expected, because the rules for Next.js don't work with a newer one yet.
- With MongoDB, the first run of the tests fetches a database of about 800 MB on Windows. `node scripts/start.mjs --test-db` uses your Atlas database instead.
- Without Git, the checks of commits and of changed tests are left out.

## What is not in it

A login, uploads, payments, emails, live chat, calls to an LLM, Docker, MCP servers, phone apps, a design, and anything about putting a project online.

## Questions and problems

Report a problem under "Issues" on GitHub. Write which AI tool you use, Windows or Mac, what you typed and the message that you got. Never copy anything from `.env` into it.

A security hole doesn't belong in a public issue. Use "Report a vulnerability" under "Security" on GitHub.

The kit is free and made by one person, so no answer is promised. A project that you have started doesn't change when the kit does.

## Licence

MIT-0: use it for anything, also without naming the kit. Your own project has no licence until you pick one in setup.

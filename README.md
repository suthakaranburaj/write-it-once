# write-it-once

[![kit](https://github.com/suthakaranburaj/write-it-once/actions/workflows/kit.yml/badge.svg)](https://github.com/suthakaranburaj/write-it-once/actions/workflows/kit.yml)

A starter for web apps that you build with an AI coding tool. It gives you a running Express and Next.js project, plus the rules and checks that keep the AI's code clean. It's made for students, hackathon teams and junior developers.

## Quick start

You need [Node.js](https://nodejs.org) 22.20 or newer (not 23 or 25) and [Git](https://git-scm.com).

1. Clone the repository under the name of your project:

   ```bash
   git clone https://github.com/suthakaranburaj/write-it-once.git my-app
   ```

2. Open the new folder in your AI tool.
3. **Type `setup`.** It asks what you are building and which database you want, then shows you a plan with sensible defaults.

The packages install while you answer, so your app is usually running within a few minutes. From there, ask for your first feature in your own words: "Add study groups with a name, a subject and a meeting time."

Without an AI tool, run `node kit/setup.mjs` and then `node scripts/start.mjs`. Other choices are options, for example `node kit/setup.mjs --database mongodb --frontend no --tests yes`.

If something goes wrong, or you don't have admin rights on Windows, see [troubleshooting](kit/docs/troubleshooting.md).

## What you get

| Part     | Built with                                                                                 |
| -------- | ------------------------------------------------------------------------------------------ |
| Server   | Express 5, TypeScript and Zod, with API docs generated from the code                       |
| Website  | Next.js 16 and TanStack Query, with data hooks and forms but no design (optional)          |
| Database | SQLite, or PostgreSQL or MongoDB if you prefer                                             |
| Tests    | Vitest and Playwright (off until you turn them on)                                         |
| Helpers  | Pagination, search, CSV, money, dates, protection against double submits and more          |
| For AI   | `AGENTS.md`, 11 skills and two read-only reviewers, `code-reviewer` and `security-checker` |

A small `notes` feature is already built, from the database to the data hooks, and new features follow its structure.

```text
server/src/modules/    one folder per feature
server/src/helpers/    shared functions, listed in docs/helpers.md
client/src/app/        pages
client/src/api/        API calls and data hooks
scripts/               start and check
.agents/skills/        instructions that the AI opens when it needs them
kit/                   setup and its templates, deleted once setup is done
```

## Commands

| Command                         | What it does                                           |
| ------------------------------- | ------------------------------------------------------ |
| `node scripts/start.mjs`        | Updates the database and starts the server and website |
| `node scripts/start.mjs --seed` | Adds example data                                      |
| `node scripts/check.mjs`        | Runs every check                                       |
| `npm run format`                | Formats all files                                      |

## How it keeps AI code clean

AI tools write the same function twice and forget rules halfway through a chat, so the kit doesn't rely on instructions alone. The rules tell the AI to search the existing helpers before it writes a new one. Then `node scripts/check.mjs` looks for what slipped through and says what to do about it:

```text
✖ copies (client)
The same code is in two places in client/src. Write it once and use it in both:
components/features/ dashboard/score-check.ts:6-11 ~ results/pass-check.ts:6-11

Not finished yet. Correct this first: copies (client)
```

The same command covers types, linting, formatting, leaked secrets, API types that no longer match the server, and tests that someone switched off. A Git hook runs a quick subset before each commit, and GitHub Actions runs everything on each pull request. [All checks](kit/docs/checks.md) are listed with the tool behind each one.

## Skills

Skills are short instructions that an AI tool loads only when they fit the task.

| Skill                                                 | What it is for                                                  |
| ----------------------------------------------------- | --------------------------------------------------------------- |
| `setup`                                               | Turns a fresh clone into your project                           |
| `new-feature`                                         | Builds a feature from the database to the data hooks            |
| `backend-standards`, `frontend-standards`, `database` | The conventions to read before changing each part               |
| `run-and-see`                                         | Uses the app in a real browser and looks at screenshots         |
| `check-my-work`                                       | Runs the checks and offers a review before you hand in          |
| `handoff`                                             | Writes a note so that a new chat or another tool can take over  |
| `ml-standards`                                        | Data sets, seeds and honest scores in machine learning projects |
| `project-report`                                      | Drafts a college report from the real code                      |
| `quiz-me`                                             | Asks you viva questions about your own code                     |

You can also [add most of them to an existing project](kit/docs/skills.md).

## Limits

- There is no login, and nothing for uploads, payments, emails, live chat, LLM calls, Docker, MCP servers or phone apps. Design and deployment are up to you.
- Passing checks don't prove that the app does what you want. Look at it yourself, or ask for `run-and-see`.
- It has been tried on Windows, with the command line versions of Claude Code, OpenCode and Antigravity. In Antigravity that covers setup and one feature so far. Files for Grok Build are included but untested. See [the test results](kit/docs/ai-tools.md).

## Why I made this

An AI tool built me a job test app. I changed the pass mark, and the app rejected me: the number was in five places, and two of them were hidden in maths. In this kit, a rule like that has one home on the server, and everything else gets it from there.

## More

- [AI tools](kit/docs/ai-tools.md): what was tested, what it costs in tokens, and how to work for free
- [Checks](kit/docs/checks.md) and [security](kit/docs/security.md), including the OWASP Top 10 and what leaves your computer
- [Skills and skill packs](kit/docs/skills.md)
- [Contributing](kit/docs/contributing.md)

## Questions and problems

Open an issue under "Issues" with your AI tool, your operating system, what you typed and the message you got. Never paste anything from `.env`. For a vulnerability, use "Report a vulnerability" under "Security" instead of a public issue.

I maintain this alone and for free, so no answer is promised. A project that you have already set up doesn't change when the kit does.

## Licence

[MIT-0](LICENSE): use it for anything, with or without credit. Your own project has no licence until you pick one during setup.

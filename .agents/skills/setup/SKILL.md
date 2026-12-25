---
name: setup
description: "Sets up a fresh copy of this kit: asks a few short questions, shows the plan, then runs the setup script. Use when the user says setup or set up, or wants to start and the folder kit/ still exists."
---

# Set up the project

If there is no folder `kit/`, say: "Setup is already done here. For a new project, take a fresh copy of the kit." Stop there.

You ask and explain. The scripts do all the file work, so don't write, move or delete files yourself. The user wants to see the app running within a few minutes, so don't explore the folder first.

## 1. Start the packages

1. Run `node --version`. It has to be 22.20 or newer, and not 23 or 25. Otherwise, or if the command is unknown, show the requirements in `README.md` and wait until Node.js is installed.
2. Run `npm ci --no-audit --no-fund` in the background. On Windows, use `npm.cmd` instead of `npm`, because PowerShell blocks the short name. Start it outside of the sandbox if you have one, because npm creates symlinks, which a sandbox on Windows blocks.

Go on right away while it runs. If your tool can't run a command in the background, skip this step, because the script installs everything later.

## 2. Ask two things

Ask one question, wait for the answer, then ask the next. Write plain text in the chat. Skip what the user has already told you.

1. **What are you building?**
2. **Which database?** Say: "**SQLite** is ready and needs nothing. PostgreSQL or MongoDB? Then I swap it in, and you need a free account."

If the user picks PostgreSQL or MongoDB, ask: "Do you have a connection string for it, or shall I show you how to get a free one?" For the second, show the matching part of `free-databases.md`. Never ask for the connection string or a password itself.

The server uses Express. If the user wants another framework, say: "Only Express for now."

## 3. Show the plan

Show all lines, and ask: "Is this right? You can change any line."

| Line | What to write |
|---|---|
| Name | A short name based on the first answer: 1 to 60 letters, digits or spaces |
| About | The first answer, in one or two sentences |
| Database | The choice |
| Server | Express |
| Website | Yes: Next.js, without a design |
| Tests for every feature | No. Say: "You can turn them on later." |
| Rules for machine learning | Yes when the first answer names a machine learning part, otherwise no |
| Licence | No. Say: "With the MIT licence, anyone may reuse your code. Without a licence, nobody gets that right." |
| Skill packs | See below |

Look in your own list of skills. superpowers is installed if you see `brainstorming`, and ponytail if you see `ponytail-review`. In the last line, write only the missing one, with what it does: superpowers plans larger work before it is built, and ponytail writes less code and reviews it. If you see both, write "both are already installed".

If the user wants the licence, ask which names go in, because a project often has a team.

Wait for a yes. It covers the whole plan, including the packs. Change nothing before that.

## 4. Run the script

Wait until `npm ci` has finished, because two installs in one folder break each other. If it failed, go on anyway: the script installs what is missing, and names the reason when it can't.

Write the command as one line, and start it outside of the sandbox too. Texts go in double quotes. Don't use double quotes (including curly ones), backticks or dollar signs inside them, because they break the line. The last option names the AI tool that the user works with: `claude-code`, `grok-build` (the former Cursor), `opencode` or `antigravity`. The script then prints the matching install lines for the skill packs.

```bash
node kit/setup.mjs --name "Mess app" --about "Meals of our hostel" --database sqlite --tool antigravity
```

Add only what the user changed in the plan: `--frontend no`, `--tests yes`, `--ml yes`, `--due "31 January"`, or `--licence yes --licence-names "Asha Rao, Ben Müller"`.

- **It stops and names files:** show them with the reason, and ask the user what to do with them.
- **It asks for `--git`:** ask the user. `--git start` is right for almost everyone.
- **A step failed:** read the reason, help fix it, and run the same line again. It continues where it stopped, and nothing is lost.

Never work around a stop, and never delete `kit/` yourself.

## 5. Start it

1. If the script names empty lines in `.env`, name them too and say where the steps are: `README.md`, under "Settings". The user types the values into `.env`, never into the chat. Wait until that is done.
2. Run `node scripts/start.mjs` in the background of your tool, like the install in part 1. It runs until it is stopped. Read its output until it prints the URLs, and show them. If your tool can't do that, add `--background`.
3. Say: "It runs while this chat is open. Later, start it yourself with `node scripts/start.mjs`."
4. If the script's list names `node scripts/start.mjs --test-db`, run it once the settings are filled in.

## 6. Add the missing packs

The script ends with the install lines for superpowers and ponytail. Use only those of a missing pack, and only if it was in the plan.

Run the lines with `npx` yourself. Lines that start with `/` can only be typed by the user, so show them exactly. For OpenCode, add its line to `opencode.jsonc` and keep everything else in that file. Install nothing that isn't in the list, and never search for other skills. The same lines are in `README.md`.

## 7. Commit it, and go on

1. If the script's list names a commit, offer it. After a yes: `git add --all`, then `git commit -m "chore: set up the project"`. A sandbox can lock `.git`: then ask your tool to run both lines outside of it from the start. If the list names no commit, don't make one, because the folder has no Git repository of its own.
2. Say how to use the packs: "Type `/brainstorming` before something big, and `/ponytail-review` for older code. After a new feature, that review runs by itself." New packs often work only in a new chat, so say that too.
3. Ask: "What shall we build first?"

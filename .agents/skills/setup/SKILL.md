---
name: setup
description: "Sets up a fresh copy of this kit: asks a few short questions, shows the plan, then runs the setup script. Use when the user says setup or set up, or wants to start and the folder kit/ still exists."
---

# Set up the project

Is there no folder `kit/`? Then say: "Setup is already done here. For a new project, take a fresh copy of the kit." Stop there.

You ask and explain. The scripts do all the work with files, so don't write, move or delete any yourself. The user wants to see the app run within a few minutes, so don't look through the folder first.

## 1. Start the packages

1. Run `node --version`. It has to be 22.20 or newer, and not 23 or 25. Otherwise, or when the command is unknown, show the part about Node.js in `README.md`, and wait until it is installed.
2. Run `npm ci --no-audit --no-fund` in the background. On Windows, write `npm.cmd` instead of `npm`, because PowerShell blocks the short name. Start it outside of the sandbox if you have one, because npm makes links, and on Windows a sandbox blocks them.

Go on at once, while it runs. Can't your tool run a command in the background? Then leave it out, because the script installs everything later.

## 2. Ask two things

Ask one question, wait for the answer, and then ask the next. Write plain text in the chat. Leave out what the user has told you already.

1. **What are you building?**
2. **Which database?** Say: "**SQLite** is ready and needs nothing. PostgreSQL or MongoDB? Then I swap it in, and you need a free account."

PostgreSQL or MongoDB? Then ask: "Do you have an address for it, or shall I show you how to get a free one?" For the second, show the part that fits from `free-databases.md`. Never ask for the address or a password itself.

The server is made with Express. Somebody wants another one? Say: "Only Express for now."

## 3. Show the plan

Show all lines, and ask: "Is this right? You can change each line."

| Line | What you write there |
|---|---|
| Name | A short one from the first answer: 1 to 60 letters, digits or spaces |
| About | The first answer, in one or two sentences |
| Database | The choice |
| Server | Express |
| Website | Yes: Next.js, without a design |
| Tests for every feature | No. Say: "You can turn them on later." |
| Rules for machine learning | Yes when the first answer names a machine learning part, otherwise no |
| Licence | No. Say: "With the MIT licence, anyone may reuse your code. Without a licence, nobody gets that right." |
| Skill packs | See below |

Look in your own list of skills. superpowers is there when you see `brainstorming`, and ponytail when you see `ponytail-review`. Write into the last line only the missing one, with what it does: superpowers plans bigger work before it is built, and ponytail writes less code and reviews it. Are both there? Then write "both are there already".

Does the user want the licence? Then ask which names go in, because a project often has a team.

Wait for a yes. It counts for the whole plan, also for the packs. Nothing is changed before it.

## 4. Run the script

Wait until `npm ci` has ended, because two installs in one folder break each other. Did it fail? Go on all the same, because the script installs what is missing and names the reason when it can't.

Write the command as one line, and start it outside of the sandbox too. The texts stand in double quotes. So use no double quotes (also no curly ones), backticks or dollar signs inside them, because they break the line. The last option names the AI tool that the user works with: `claude-code`, `grok-build` (the former Cursor), `opencode` or `antigravity`. The script then prints the right lines for the skill packs.

```bash
node kit/setup.mjs --name "Mess app" --about "Meals of our hostel" --database sqlite --tool antigravity
```

Add only what the user has changed in the plan: `--frontend no`, `--tests yes`, `--ml yes`, `--due "31 January"`, or `--licence yes --licence-names "Asha Rao, Ben Müller"`.

- **It stops and names files:** show them with its reason, and ask the user what to do with them.
- **It asks for `--git`:** ask the user. `--git start` is right for nearly everybody.
- **A step failed:** read the reason, help to repair it, and run the same line again. It goes on and loses nothing.

Never work around a stop, and never delete `kit/` by hand.

## 5. Start it

1. Does the script name empty lines in `.env`? Name them, and say where the steps are: `README.md`, under "Settings". The user types the values there, and never in the chat. Wait until it is done.
2. Run `node scripts/start.mjs` in the background of your tool, like the packages in part 1. It goes on until somebody stops it. Read its output until it prints the addresses, and show them. Can't your tool do that? Then add `--background`.
3. Say: "It runs while this chat is open. Later, start it yourself with `node scripts/start.mjs`."
4. Does the list of the script name `node scripts/start.mjs --test-db`? Run it, once the settings are filled in.

## 6. Add the missing packs

The script ends with the lines for superpowers and ponytail. Take only those of a missing one, and only when the plan had it.

Run the lines with `npx` yourself. Lines that start with `/` can only be typed by the user, so show them exactly. For OpenCode, write its line into `opencode.jsonc` and keep everything else there. Add nothing that isn't in the list, and never search for other skills. The same lines are in `README.md`.

## 7. Save it, and go on

1. Does the list of the script name a commit? Offer it. After a yes: `git add --all`, then `git commit -m "chore: set up the project"`. A sandbox can lock `.git`: then ask your tool to run both lines outside of it from the start. The list has no commit? Then don't make one, because the folder has no Git repository of its own.
2. Say how to start the packs: "Type `/brainstorming` before something big, and `/ponytail-review` after a feature." New packs often work only in a new chat, so say that too.
3. Ask: "What shall we build first?"

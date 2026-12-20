---
name: setup
description: "Sets up a fresh copy of this kit: asks a few short questions, shows the plan, then runs the setup script. Use when the user says setup or set up, or wants to start and the folder kit/ still exists."
---

# Set up the project

Is there no folder `kit/`? Then say: "Setup is already done here. For a new project, take a fresh copy of the kit." Stop there.

You ask and explain. The script `kit/setup.mjs` does all the work with files, so don't write, move or delete any yourself.

## 1. Look at Node.js

Run `node --version`. It has to be 22.20 or newer, and not 23 or 25. Otherwise, or when the command is unknown, show the part about Node.js in `README.md`, and wait until it is installed.

## 2. Ask

Ask one question, wait for the answer, and then ask the next. Write plain text in the chat. Show the answer in **bold** that you would take, and say that "choose for me" takes it. Leave out what the user has told you already.

1. **What are you building, and when is it due?**
2. **Shall I add a website with Next.js?** It comes without a design. **Yes**, or no for only a server.
3. **Which database: PostgreSQL, MongoDB or SQLite?** For a hackathon **SQLite**, because it is a file and needs nothing. For everything else **PostgreSQL**.

   PostgreSQL or MongoDB? Then ask: "Do you have an address for it, or shall I show you how to get a free one?" For the second, show the part that fits from `free-databases.md`. Never ask for the address or a password itself.
4. **Shall I write tests for every feature?** For a hackathon **no**, because they take time. For everything else **yes**.

The server is made with Express. Somebody wants another one? Say: "Only Express for now."

## 3. Show the plan

Pick a short name from the first answer. Show all lines, and ask: "Is this right? You can change each line."

| Line | What you write there |
|---|---|
| Name | 1 to 60 letters, digits or spaces |
| About | The first answer, in one or two sentences |
| Due | The date, or what the user said |
| Server | Express |
| Website | yes or no |
| Database | the choice |
| Tests for every feature | yes or no |
| Rules for machine learning | Yes when the first answer names a machine learning part, otherwise no |
| Licence | No. Say: "With the MIT licence, anyone may reuse your code. Without a licence, nobody gets that right." |

Does the user want the licence? Then ask which names go in, because a project often has a team.

Wait for a yes. Nothing is changed before it.

## 4. Run the script

Write it as one line. Leave out every double quote (also the curly ones), every backtick and every dollar sign from the texts, because a terminal would read them as orders. The last option is the AI tool that you are: `claude-code`, `grok-build` (the former Cursor), `opencode` or `antigravity`.

```bash
node kit/setup.mjs --name "Mess app" --about "Meals of our hostel" --due "31 January" --database sqlite --frontend yes --tests yes --ml no --licence no --tool claude-code
```

With a licence, write `--licence yes --licence-names "Asha Rao, Ben Müller"` instead.

It runs for several minutes, because it installs the packages. Give it ten minutes, or run it in the background and wait for its end.

- **It stops and names files that are not committed:** show them, and ask the user what to do with them.
- **It asks for `--git`:** ask the user. `--git start` is right for nearly everybody.
- **A step failed:** read the reason, help to repair it, and run the same line again. It goes on and loses nothing.

Never work around a stop, and never delete `kit/` by hand.

## 5. Offer the skill packs

The script ends with the packs and skills that fit, and the line for each. Offer them in two messages, and wait for an answer each time:

1. superpowers and ponytail: what each one does, and what it costs. Your suggestion: **yes, both**.
2. The official skills from the list: **yes**.

Run the lines with `npx` yourself. Lines that start with `/` can only be typed by the user, so show them exactly. For OpenCode, write its line into `opencode.jsonc` and keep everything else there. Add nothing that isn't in the list, and never search for other skills.

A no is fine. The same lines are in `README.md`.

## 6. Start it

1. Does the script name empty lines in `.env`? Name them, and say where the steps are: `README.md`, under "Settings". The user types the values there, and never in the chat. Wait until it is done.
2. Run `node scripts/start.mjs --background`, and show the addresses that it prints.
3. Does the list of the script name `node scripts/start.mjs --test-db`? Run it, once the settings are filled in.
4. Does that list name a commit? Offer it. After a yes: `git add --all`, then `git commit -m "chore: set up the project"`. The list has no commit? Then don't make one, because the folder has no Git repository of its own.
5. Ask: "What shall we build first?" New packs often work only in a new chat, so say that too.

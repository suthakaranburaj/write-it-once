# Skills

The kit's own skills are in `.agents/skills/`. Setup keeps the ones that fit your project.

## Add them to a project you already have

These commands install only the skills, into the folder you run them in. On 2026-12-20, `quiz-me`, `handoff`, `project-report` and `ml-standards` were each run once in a small Python project. The others haven't been tested outside the kit.

- **Any project**, including Python, Java or a notebook:

  ```bash
  npx skills@1.11.0 add suthakaranburaj/write-it-once --skill quiz-me handoff project-report check-my-work database ml-standards --copy
  ```

- **A project with a web page:**

  ```bash
  npx skills@1.11.0 add suthakaranburaj/write-it-once --skill run-and-see --copy
  ```

- **Only a project with the same structure as this kit** (Express, Next.js):

  ```bash
  npx skills@1.11.0 add suthakaranburaj/write-it-once --skill new-feature backend-standards frontend-standards --copy
  ```

`setup` only works in a fresh copy of the kit. It can't convert an existing project.

## Skill packs

superpowers and ponytail are two packs that setup offers if your AI tool doesn't have them yet. The official skills below them are yours to add. All of them are made by other people, and the kit works without them.

In one test with Claude Code, the same five features took about a third less time and code with both packs, but the pages came out with less on them. That is one test on a busy machine, so take the times as rough. Most of the official skills made no difference, because the AI opened the kit's own skills instead. The full numbers are in `kit/results/packs.md` and `kit/results/official-skills.md`.

The token counts below say how much each one adds to the start of a chat. The first two were measured in OpenCode on 2026-12-20. In Claude Code, both together add about 4,200 tokens. The others are estimates from their files.

<!-- packs -->

- superpowers: plans larger work before building it, looks for the root cause of a bug, and writes the test first. About 2,900 tokens.
- ponytail: writes less code, and reviews a change or a whole project for unnecessary code. About 2,100 tokens.
- vercel-react-best-practices: performance rules for React and Next.js. About 90 tokens.
- web-design-guidelines: a review of your pages against a list of design rules. About 60 tokens.
- playwright-cli: the full command reference for the browser tool that run-and-see uses. About 55 tokens.
- supabase-postgres-best-practices: help with slow queries in PostgreSQL. About 220 tokens.
- mongodb-schema-design: schema design for MongoDB. About 150 tokens.
- prisma-client-api: the complete Prisma Client API, for version 7. About 85 tokens.

How to install the two packs in each AI tool:

- Claude Code: `/plugin install superpowers@claude-plugins-official`, then `/plugin marketplace add DietrichGebert/ponytail`, then `/plugin install ponytail@ponytail`. Lines that start with / go into the chat, each as its own message.
- Grok Build (the former Cursor): `/add-plugin superpowers`, then `npx skills@1.11.0 add DietrichGebert/ponytail@v5.4.0 --skill "*" --agent cursor --copy -y`
- OpenCode: `"plugin": ["superpowers@git+https://github.com/obra/superpowers.git#v7.1.0", "@dietrichgebert/ponytail@5.4.0"]` goes into `opencode.jsonc`, inside the outer { }. In OpenCode 2 the word is `plugins`.
- Antigravity: `npx skills@1.11.0 add obra/superpowers@v7.1.0 --skill "*" --agent antigravity --copy -y`, then `npx skills@1.11.0 add DietrichGebert/ponytail@v5.4.0 --skill "*" --agent antigravity --copy -y`

How to install the official skills. Replace `<tool>` with one of `claude-code`, `cursor`, `opencode`, `antigravity`:

```text
npx skills@1.11.0 add vercel-labs/agent-skills@18e8440f8e9eebe072fe1617bf19af957e942a97 --skill vercel-react-best-practices --agent <tool> --copy -y
npx skills@1.11.0 add vercel-labs/agent-skills@18e8440f8e9eebe072fe1617bf19af957e942a97 --skill web-design-guidelines --agent <tool> --copy -y
npx skills@1.11.0 add microsoft/playwright-cli@d699ce8a1bab86b75e25caf3c465b821b1ca24a1 --skill playwright-cli --agent <tool> --copy -y
npx skills@1.11.0 add supabase/agent-skills@c9be0e931b7930f7d02126d04774d904c381e7d7 --skill supabase-postgres-best-practices --agent <tool> --copy -y
npx skills@1.11.0 add mongodb/agent-skills@8ac2ad547e92e29c2c4e4ceb692088a214e14967 --skill mongodb-schema-design --agent <tool> --copy -y
npx skills@1.11.0 add prisma/skills@76973cd0a86111a590b20fa3a2f7549b2eba0988 --skill prisma-client-api --agent <tool> --copy -y
```

`npx skills` sends anonymous usage data. To turn that off, run this first: `$env:DISABLE_TELEMETRY = 1` in PowerShell, or `export DISABLE_TELEMETRY=1` in any other shell.

<!-- /packs -->

- The plugin commands of Claude Code and Grok Build install for your whole machine, or ask you where. The `npx` commands and the OpenCode line only affect this project.
- If a pack shows up twice, it is installed both as a plugin and as files. Remove one: `/plugin remove ponytail` removes the plugin, and `npx skills@1.11.0 remove` lets you pick the files from a list.
- ponytail's own page suggests copying its `AGENTS.md` into your project. Don't do that here, because it would replace your project's rules.
- Never install skills from a source you don't know. They can make the AI do harm.

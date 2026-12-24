# AI tools

The kit has files for four AI tools: Claude Code, OpenCode, Antigravity and Grok Build. All of them read `AGENTS.md` and the skills in `.agents/skills/`, or a copy of them.

## Which AI tools were tested

Each entry is based on one or two runs on Windows, so treat it as a hint and not as proof. Free models change often. `kit/results/` has the notes from every run.

| Tool                             | Where        | Version and model                                      | Setup             | A new feature     | Standards open by themselves | `run-and-see`     | Reviewers can't change files |
| -------------------------------- | ------------ | ------------------------------------------------------ | ----------------- | ----------------- | ---------------------------- | ----------------- | ---------------------------- |
| Claude Code                      | command line | 2.1.353, Claude Opus 5.5                               | works, 2026-12-20 | works, 2026-12-20 | works, 2026-12-20            | works, 2026-12-20 | works, 2026-12-20            |
| OpenCode                         | command line | 2.6.4, big-pickle and subq-savant-1.4-free (both free) | works, 2026-12-20 | works, 2026-12-20 | works, 2026-12-20            | works, 2026-12-20 | works, 2026-12-20            |
| OpenCode                         | desktop app  | -                                                      | not tested        | not tested        | not tested                   | not tested        | not tested                   |
| Antigravity                      | command line | 1.6.4, Gemini Helium (High)                            | works, 2026-12-24 | works, 2026-12-24 | not tested                   | not tested        | not tested                   |
| Antigravity                      | IDE          | -                                                      | not tested        | not tested        | not tested                   | not tested        | not tested                   |
| Grok Build (the former Cursor)   | desktop app  | -                                                      | not tested        | not tested        | not tested                   | not tested        | not tested                   |
| Codex, GitHub Copilot and others | -            | -                                                      | not tested        | not tested        | not tested                   | not tested        | not tested                   |

In Antigravity, the feature was planned and built with the Superpowers pack. The checks stopped it several times, mostly for copied code, and it passed all of them at the end.

GitHub runs setup and all checks on Linux, Windows and a Mac. Nobody has tried the AI tools themselves on a Mac.

## What it costs at the start of a chat

A real measurement in Claude Code: about 1,900 tokens. That is the difference between a project with the kit and an empty folder, read from `/context` in version 2.1.353 on 2026-12-20. Other tools can need more or less. The two [skill packs](skills.md#skill-packs) add about 4,200 tokens together.

A check keeps the rules and the skill names from growing beyond 2,000 tokens, counting four letters as one token.

## Working for free

You don't have to pay for any of this. Antigravity and OpenCode both offer free models. Node.js, Git, GitHub and SQLite cost nothing either, Neon has a free plan for PostgreSQL, and MongoDB Atlas has one for MongoDB. Claude's free plan doesn't include Claude Code.

Free models have usage limits, and you can hit one in the middle of a feature. Commit each finished step, so that another model or tool can pick up from there. The `handoff` skill writes the note for it.

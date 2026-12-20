---
name: handoff
description: "Writes docs/handoff.md so that a new chat or another AI tool can go on with the work. Use when the user stops in the middle, changes the AI tool, or asks for a handoff."
---

# Hand the work over

The reader knows nothing from this chat. Whatever isn't in the note or in the files is lost.

1. **Look before you write.** In a project with Git, run `git status --short` and `git log --oneline -5`. Run the project's checks now, so that the note tells how things are and not how they were. `node scripts/check.mjs` runs them all, if it is there.
2. **Write `docs/handoff.md`**, at most 60 lines. Replace an old one. An old note that is still open goes into the new one.
3. **Read it once as a stranger.** Could you go on with only this file and the project? Then tell the user what to write in the new chat: "Read docs/handoff.md and go on."

## The parts of the note

```md
# Handoff, <date and time>

Run the checks before you trust this note. The files may have changed since it was written.

## Goal

What the user wants, in their own words, and what they decided on the way.

## Done and checked

- What works, each with the command or the look that proved it.

## Left

- What is missing, in the order in which it should be done.

## Files that matter

- The path, and in a few words what it is for.

## Open problems

- What fails, with the first line of the error, and what was tried already.

## Next step

One step that can be started right away.
```

## Rules

- Point to files and don't copy them. A path and a line are enough.
- "Done" only for what you saw working. Everything else is under "Left", with "written, but not checked".
- No part is left out. Nothing to say there? Write "Nothing".
- No secrets: no password, no key, no address of a database. Name only the line in `.env` that is needed.
- Save nothing in Git for the user, and repair nothing on the way. Say what isn't saved yet.

You are the reader of such a note? Run its checks first, compare the note with the files, and say what differs before you go on.

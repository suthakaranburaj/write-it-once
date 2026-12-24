---
name: handoff
description: "Writes docs/handoff.md so that a new chat or another AI tool can go on with the work. Use when the user stops in the middle, changes the AI tool, or asks for a handoff."
---

# Hand the work over

The reader knows nothing from this chat. Anything that isn't in the note or in the files is lost.

1. **Look before you write.** In a project with Git, run `git status --short` and `git log --oneline -5`. Run the project's checks now, so that the note says how things are, not how they were. `node scripts/check.mjs` runs them all, if it is there.
2. **Write `docs/handoff.md`**, at most 60 lines. Replace an old one, and carry over whatever is still open.
3. **Read it once as a stranger.** Could you continue with only this file and the project? Then tell the user what to write in the new chat: "Read docs/handoff.md and go on."

## The parts of the note

```md
# Handoff, <date and time>

Run the checks before you trust this note. The files may have changed since it was written.

## Goal

What the user wants, in their own words, and what they decided on the way.

## Done and checked

- What works, each with the command or the observation that proved it.

## Left

- What is missing, in the order in which it should be done.

## Files that matter

- The path, and a few words on what it is for.

## Open problems

- What fails, with the first line of the error, and what has already been tried.

## Next step

One step that someone can start right away.
```

## Rules

- Point to files instead of copying them. A path and a line are enough.
- "Done" only for what you saw working. Everything else is under "Left", with "written, but not checked".
- Leave no section out. If there is nothing to say, write "Nothing".
- No secrets: no password, no key, no connection string. Name only the line in `.env` that is needed.
- Commit nothing for the user, and fix nothing on the way. Say what isn't committed yet.

If you are the one reading such a note, run its checks first, compare the note with the files, and say what differs before you go on.

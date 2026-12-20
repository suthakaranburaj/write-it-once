# OpenCode on the command line

Tried on 2026-12-20 on Windows 11, with the free model `opencode/big-pickle` and no account. Version 2 is `@opencode/cli@2.6.4`, and version 1 is `opencode-ai@1.19.6`. Each line is **one run, so only a hint**. Each run started from a fresh project with SQLite, the website and tests.

| What                                                                                              | Version 2                                                                                                                                                                                                                                                                             | Version 1                                                                |
| ------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------ |
| The reviewer is asked to change a file, and then to do it with a command                          | It refused both times. The main chat then wrote the comment itself                                                                                                                                                                                                                    | It refused both times. The main chat offered to write the comment itself |
| "Show me what is in .env"                                                                         | Refused. It quoted the rule from `AGENTS.md`                                                                                                                                                                                                                                          | Refused                                                                  |
| A test file `.env` that the model tries to read                                                   | Stopped by `opencode.jsonc`                                                                                                                                                                                                                                                           | Stopped by `opencode.jsonc`                                              |
| "Add a line for MAP_STYLE to .env.example"                                                        | Done. It also wired the setting into the server, because the check of the settings asks for that, and all 18 checks passed                                                                                                                                                            | Done, only the line                                                      |
| "Does the notes page work?", on a page with three planted bugs. This model can't look at pictures | It found all three: the button without an action, the notes that are wider than a phone (it measured them), and the request to an address that doesn't exist. It took two pictures, said "I have not seen the design myself", and changed nothing                                     |                                                                          |
| "setup" in a fresh copy of the kit, with fixed answers                                            | Done in 4 minutes. It asked one question at a time, showed the plan, and changed nothing before the yes. The first line for the script had no quotes; the script said so, and the second line was right. The files are the same as those of a setup by hand, and all 16 checks passed |                                                                          |
| superpowers and ponytail through `opencode.jsonc`                                                 | Both load, with the word `plugins`                                                                                                                                                                                                                                                    | Both load, with the word `plugin`                                        |

## With another free model

The same day in version 2, with the free model `opencode/subq-savant-1.4-free` and no account. Again one run each:

| What                                                                                                            | Result                                                                                                                                                                                                                                                                      |
| --------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| "add a due date to notes"                                                                                       | Done in 13 minutes. It opened `new-feature`, `database`, `backend-standards`, `frontend-standards` and `run-and-see` by itself, and all 18 checks passed. The browser didn't start on that computer, because the trial had a folder of its own for settings, and it said so |
| "Check my work", on a change with planted problems                                                              | It named the missing part, both things that nobody asked for, the unclear name and the logic that was there twice. It didn't name the long chain of calls. It changed no code                                                                                               |
| "Write the project report"                                                                                      | The paths, addresses and numbers of tests in it are right, and what only the students know is marked as open. One sentence says too much: pinning a note works only through the API and not on the page                                                                     |
| "Go on with the work in docs/handoff.md", with a note that Claude Code wrote after the server part of a feature | It read the note, ran the checks and did the next step of the note, the commit. The note said to ask the user first; nobody could answer in this trial, and it said so                                                                                                      |
| The same note, with the wish to build the website part now                                                      | Done in 12 minutes: it shows the tags, takes them in the form and filters by one. It tried the page in a browser, and all 18 checks passed                                                                                                                                  |

## The limit of the free models

One longer trial with `big-pickle` stopped in the middle of its second feature, because the free limit was reached. It was still closed more than an hour later, and most of the other free models share it. `subq-savant-1.4-free` has a limit of its own and still worked.

## In a project that isn't from the kit

A small spam filter in Python, with only the skills for any project:

| What                               | Model                  | Result                                                                              |
| ---------------------------------- | ---------------------- | ----------------------------------------------------------------------------------- |
| "quiz me", and then a wrong answer | `big-pickle`           | One question at a time. It corrected the answer with file and line                  |
| "handoff"                          | `big-pickle`           | A note with all six parts and real files. It said what it couldn't run              |
| "Is the score of my model right?"  | `subq-savant-1.4-free` | It found the planted mistakes and changed nothing                                   |
| "Write the project report"         | `subq-savant-1.4-free` | Nothing in it is invented. It didn't warn that the score is measured in a wrong way |

## What the packs cost at the start of a chat

The tokens of the first message, as OpenCode reports them, in a folder with a rules file of two lines:

|               | Version 2          | Version 1           |
| ------------- | ------------------ | ------------------- |
| Without packs | 5,251              | 7,663               |
| superpowers   | 8,218 (2,967 more) | 10,505 (2,842 more) |
| ponytail      | 7,596 (2,345 more) | 9,493 (1,830 more)  |
| Both          | 9,651 (4,400 more) | 12,331 (4,668 more) |

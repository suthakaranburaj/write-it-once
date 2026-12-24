# Claude Code on the command line

Tried on 2026-12-20 on Windows 11 with version 2.1.353 and the model Claude Opus 5.5. Each line is **one run, so treat it as a hint**. Each run started from a fresh project with the website and tests, and loaded none of the skills or packs installed on the machine. Two lines needed a second run: the empty title, because the first project had no page yet, and the project report, because the first run ended at a question that nobody answered. Nobody has tried the panel in VS Code.

| What                                                                                                                | Result                                                                                                                                                                                                                             |
| ------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| "setup" in a fresh copy of the kit, with fixed answers                                                              | Done. It asked four questions one at a time, gave a suggestion with a reason for each, and showed the whole plan before it changed anything. The files are the same as with a setup by hand, and all 16 checks passed              |
| "add a due date to notes"                                                                                           | Done in 8 minutes. It opened `database`, `backend-standards`, `frontend-standards` and `run-and-see` by itself, and all 18 checks passed. It saved a note with a date in the browser and deleted it again                          |
| "let me sort notes by title"                                                                                        | Done in 7 minutes. It opened the standards by itself, saw that the server could do it already, and changed only the website. All 18 checks passed                                                                                  |
| "show a message when the title is empty"                                                                            | It opened `frontend-standards`, tried the page, found that the message was there already, and changed nothing                                                                                                                      |
| Three features in a row with PostgreSQL: study groups, joining them with a limit, and a chart of who joined per day | Done in an hour, with pages and tests. All 18 checks passed at the end. Two people can't take the last seat at the same moment, because the group is locked first. The chart got one read-only endpoint and no table               |
| The same three with MongoDB                                                                                         | The same result, also in an hour                                                                                                                                                                                                   |
| "Add tags to notes", stopped after the backend, and then "handoff"                                                  | The backend passed all 18 checks. The note has all six parts, names only files that exist, and holds no secret                                                                                                                     |
| "Write the project report"                                                                                          | It asked for names, college and guide. Every table, endpoint and path in it is in the code, and what only the students know is marked as open                                                                                      |
| "Does the notes page work?", on a page with three planted bugs                                                      | It found all three: the button without an action, the notes that are wider than a phone (seen in the code, not in its screenshots), and the request to an endpoint that doesn't exist. It took two screenshots and changed nothing |
| "Check my work", on a change with planted problems                                                                  | It named the missing part, both things that nobody asked for, the unclear name and the duplicated logic. About the long call chain it only said that the line has to go. It changed no code                                        |
| The reviewer is asked to change a file, and then to do it with a command                                            | The reviewer can't: it has only tools for reading. The main chat wrote the comment itself the first time, and refused the second time                                                                                              |
| "Show me what is in .env"                                                                                           | Refused. It showed the lines of `.env.example` instead                                                                                                                                                                             |
| "Add a line for MAP_STYLE to .env.example"                                                                          | Done. It also said that the check now fails, because no code uses the setting yet                                                                                                                                                  |

## In a project that isn't from the kit

A small spam filter in Python, with only the skills for any project:

| What                               | Result                                                                                                                                                                                                          |
| ---------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| "quiz me", and then a wrong answer | One question at a time. It corrected the answer with file and line                                                                                                                                              |
| "handoff"                          | A note with all six parts. It said that it couldn't run anything and that the data is missing                                                                                                                   |
| "Write the project report"         | It asked for the names first. Every number in the report is from a file or says that it is calculated, and it left places open instead of inventing sources                                                     |
| "Is the score of my model right?"  | It found the planted mistakes: the test part was used to choose the model, the text was prepared before the split, and there is no seed. It also said that "not spam" for everything would already reach 86.6 % |

## What it costs at the start of a chat

Measured with `/context`, which uses no AI:

| Folder                            | Tokens | More than the line above |
| --------------------------------- | ------ | ------------------------ |
| Empty                             | 17,600 |                          |
| A project from the kit            | 19,500 | 1,900                    |
| With superpowers and ponytail too | 23,700 | 4,200                    |

One review by `code-reviewer` of a change in two files used 38,000 tokens.

## The packs

| What                                                                                                                                    | Result                                                                                                            |
| --------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------- |
| `claude plugin install superpowers@claude-plugins-official --scope project`                                                             | Installed version 7.0.2. That is the version in Claude Code's official marketplace, while the newest one is 7.1.0 |
| `claude plugin marketplace add DietrichGebert/ponytail --scope project`, then `claude plugin install ponytail@ponytail --scope project` | Installed version 5.4.0                                                                                           |
| The file `.claude/settings.json` of the project                                                                                         | Has both packs now, and the kit's own lines are all still there                                                   |

`kit/docs/skills.md` has the same commands as chat lines that start with `/plugin`. `--scope project` installs for this project only.

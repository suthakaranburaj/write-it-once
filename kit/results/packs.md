# superpowers and ponytail, with and without

Tried on 2026-12-20 and 2026-12-21 with Claude Code 2.1.353 and Claude Opus 5.5 on Windows 11. The packs were superpowers 7.0.2 and ponytail 5.4.0, always both together. **That is one run with and one without, so treat it as a hint.**

Both runs built the same app, a lost and found for a college, in a fresh project from this kit with SQLite, the website and tests. The five requests are in `kit/trials/prompts/five-features.md`: add and find things, claim one, a chart per day, steps from found to returned, and a file for Excel. Each request was a new chat that built on the one before.

|                                                                | Without packs                                                           | With both packs                                                                |
| -------------------------------------------------------------- | ----------------------------------------------------------------------- | ------------------------------------------------------------------------------ |
| Features that were finished                                    | 5 of 5                                                                  | 5 of 5                                                                         |
| Points of a written list, asked of the running server          | all 24                                                                  | all 23                                                                         |
| On the page                                                    | Everything, also the buttons to accept a claim and to give a thing back | The page shows the steps. Accepting and giving back are commands on the server |
| Time                                                           | 80 minutes                                                              | 55 minutes                                                                     |
| Tokens written                                                 | 209,000                                                                 | 155,000                                                                        |
| Tokens read, without the cache                                 | 780,000                                                                 | 661,000                                                                        |
| Lines of code                                                  | 2,084                                                                   | 1,319                                                                          |
| Lines of tests                                                 | 1,272                                                                   | 631                                                                            |
| Checks that failed at the end of a feature                     | 1 of 5, a file name                                                     | 0 of 5                                                                         |
| Duplicated code that `node scripts/check.mjs` found at the end | none                                                                    | none                                                                           |

Other trials ran on the same machine at the same time, so the times are rough. The failed check came from the trial setup: the AI knew the right name, but wasn't allowed to rename a file there.

What this means for you:

- With the packs, Claude was faster, wrote about a third less code and half as many tests. It also built less that you can click. Ask for the buttons if you want them.
- No skill of a pack was opened in these runs. So if the packs made the difference, it came from the rules that they load at the start of each chat. It may also be chance. The kit's own `new-feature` skill was opened each time, with and without the packs.
- The list has one more point on the left, because each finder has a private link there, and the list asks whether a wrong link is rejected.
- The judge knew after the second feature which project had the packs, because the answers of the AI showed it. That is why the points are requests to the server and not opinions.

With both packs and tests turned off, the first feature was built once more: done in 9 minutes, all 16 checks passed, and no test file was written.

According to its code, ponytail also gives its rules to each agent that Claude starts, so `code-reviewer` and `security-checker` would get them too. No agent was started in these runs. Their own rules say that they win when the two differ.

What the packs cost at the start of a chat is in `claude-code.md` and `opencode.md`.

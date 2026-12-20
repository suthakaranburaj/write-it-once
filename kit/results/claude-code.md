# Claude Code

Tried on 2026-12-20 on Windows 11 with version 2.1.353, on the command line and with an empty settings folder. No AI has answered here yet, so this is only about installing.

| What                                                                                                                                    | Result                                                                                                  |
| --------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| `claude plugin install superpowers@claude-plugins-official --scope project`                                                             | Installed version 7.0.2. That is what the official list of Claude Code has, and the newest one is 7.1.0 |
| `claude plugin marketplace add DietrichGebert/ponytail --scope project`, then `claude plugin install ponytail@ponytail --scope project` | Installed version 5.4.0                                                                                 |
| The file `.claude/settings.json` of the project                                                                                         | Has both packs now, and the kit's own lines are all still there                                         |

The README shows the same commands as lines for the chat, with `/plugin` in front. `--scope project` installs for this project only.

Not tried yet: setup, a new feature, the standards, the reviewers, `run-and-see`, and what the rules and packs cost at the start of a chat.

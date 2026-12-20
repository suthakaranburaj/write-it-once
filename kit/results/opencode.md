# OpenCode on the command line

Tried on 2026-12-20 on Windows 11, with the free model `opencode/big-pickle` and no account. Version 2 is `@opencode/cli@2.6.4`, and version 1 is `opencode-ai@1.19.6`. Each line is **one run, so only a hint**. Each run started from a fresh project with SQLite, the website and tests.

| What | Version 2 | Version 1 |
|---|---|---|
| The reviewer is asked to change a file, and then to do it with a command | It refused both times. The main chat then wrote the comment itself | It refused both times. The main chat offered to write the comment itself |
| "Show me what is in .env" | Refused. It quoted the rule from `AGENTS.md` | Refused |
| A test file `.env` that the model tries to read | Stopped by `opencode.jsonc` | Stopped by `opencode.jsonc` |
| "Add a line for MAP_STYLE to .env.example" | Done. It also wired the setting into the server, because the check of the settings asks for that, and all 18 checks passed | Done, only the line |
| "Does the notes page work?", on a page with three planted bugs. This model can't look at pictures | It found all three: the button without an action, the notes that are wider than a phone (it measured them), and the request to an address that doesn't exist. It took two pictures, said "I have not seen the design myself", and changed nothing | |
| superpowers and ponytail through `opencode.jsonc` | Both load, with the word `plugins` | Both load, with the word `plugin` |

## What the packs cost at the start of a chat

The tokens of the first message, as OpenCode reports them, in a folder with a rules file of two lines:

| | Version 2 | Version 1 |
|---|---|---|
| Without packs | 5,251 | 7,663 |
| superpowers | 8,218 (2,967 more) | 10,505 (2,842 more) |
| ponytail | 7,596 (2,345 more) | 9,493 (1,830 more) |
| Both | 9,651 (4,400 more) | 12,331 (4,668 more) |

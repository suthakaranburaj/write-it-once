# Troubleshooting

## Installing without admin rights on Windows

- **Node.js:** download the "Standalone Binary (.zip)" and unpack it into a folder of your own, such as `C:\Users\you\node`. Search the Start menu for "environment variables for your account", open `Path` and add that folder.
- **Git:** the "Portable" version needs no admin rights either.

## Getting a copy without cloning

"Use this template" on GitHub and the ZIP download both work. Either way, keep `&` and `%` out of the folder's path, because npm can't handle them.

## "Running scripts is disabled on this system"

This is the default in PowerShell. Type `npm.cmd` instead of `npm` and `npx.cmd` instead of `npx`, or use the Command Prompt.

## npm says that ESLint 9 is outdated

That is expected. The rules for Next.js don't work with a newer version yet.

## The first MongoDB test run takes long

It downloads a database of about 800 MB on Windows. To use your Atlas database instead, run `node scripts/start.mjs --test-db`.

## Some checks are skipped

Without a Git repository, the checks of commits and of changed tests are left out. To turn them on, run `git init` and then `npm install`.

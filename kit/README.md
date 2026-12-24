# For the owner of the kit

Setup removes this folder, so students never see this page.

## GitHub's email says that the monthly run failed

1. Open the run from the email, and copy its red part.
2. Give it to an AI chat in this folder: "The monthly run failed. Find the cause and repair it."
3. Release an update.

## Release an update

1. Raise the versions in the `package.part.json` files in `kit/base/`.
2. `node kit/update-lock.mjs` writes the new lock file. It stops when npm knows a hole.
3. `node kit/update-ready.mjs` writes the ready project in the main folder again. Run it after each change in `kit/base/`.
4. `npm ci --prefix kit` once, then `npm test --prefix kit`, and then `node kit/test-setup.mjs` for all 13 cases. One alone: `--case 5`.
5. Commit, push, and wait until the run on GitHub is green.
6. Make a tag: `git tag v1.0.1`, and then `git push --tags`.

The packs and their versions are in `kit/lib/packs.json`.

## The monthly run stops by itself

GitHub pauses it after 60 days without a change in the repository. Switch it on again under Actions, `kit`, "Enable workflow".

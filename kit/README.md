# Maintaining the kit

Setup deletes this folder, so users never see it in their projects. How the repository is put together and tested is in [contributing](docs/contributing.md).

## Release an update

1. Bump the versions in the `package.part.json` files in `kit/base/`.
2. Run `node kit/update-lock.mjs` to regenerate the lockfile. It stops if npm knows of a vulnerability.
3. Run `node kit/update-ready.mjs` to regenerate the project in the main folder. This is needed after every change in `kit/base/`.
4. Run `npm ci --prefix kit` once, then `npm test --prefix kit`, then `node kit/test-setup.mjs` for all 13 cases, or add `--case 5` for a single one.
5. Commit, push and wait until the run on GitHub is green.
6. Tag it: `git tag v1.0.1`, then `git push --tags`.

The versions of the skill packs are pinned in `kit/lib/packs.json`.

## When the monthly run fails

1. Open the run from GitHub's email and copy the error.
2. Give it to an AI chat in this folder: "The monthly run failed. Find the cause and fix it."
3. Release an update.

## When the monthly run stops

GitHub pauses scheduled workflows after 60 days without a change in the repository. Turn it on again under Actions, `kit`, "Enable workflow".

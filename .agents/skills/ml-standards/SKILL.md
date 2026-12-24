---
name: ml-standards
description: "Rules for machine learning projects: folders, data sets, seeds, splits, honest scores, notebooks, and a model inside an app. Use when work touches training, data, notebooks or a model file."
---

# Machine learning

## Where things go

- `data/`: the data sets. Git has to ignore this folder, with the line `/data/` in `.gitignore`.
- `models/`: what the training produces, such as `.pkl`, `.pt` or `.onnx` files. Git has to ignore it too: `/models/`.
- `notebooks/`: for experiments and for looking at data.
- `src/`: code that is used more than once. A notebook imports it from there instead of keeping a copy.
- `results/`: scores and charts, written only by scripts and never by hand. Commit it.
- `DATA.md`: where the data comes from.

GitHub rejects files over 100 MiB, and a file that was committed once stays in the history, so add both lines before the first commit. The README says where to get the data sets and the trained model.

## `DATA.md`

Five things for each data set: its name, the link, the licence, the download date, and how it was split. If you find no licence, write that, and tell the user to ask their guide before handing in.

## Honest results

1. **Set the seed** for everything random, and write it into the results file.
2. **Split first, prepare after.** Scaling, filling gaps, choosing columns and adding rows use the training part only. Otherwise the test data leaks into the training, and the score is too good.
3. **Keep together what belongs together.** Two pictures of the same person, or copies of the same row, are never on both sides. With time-based data, the test part is the most recent.
4. **Tune on the validation part.** The test set is used once, at the end.
5. **Never change the test data or the scoring code to get a better score.** A low score is a result too. Say what may have caused it.
6. **Every number in a report is copied from a file in `results/`.** One command writes that file, with the scores, the seed, the date, the size of each part and the settings.

If a score looks very good, look for a mistake first: a column that gives the answer away, or rows that are on both sides.

## Notebooks

- A notebook runs from top to bottom in a fresh session. Restart it and run all before you say that it works.
- Training that a report depends on doesn't belong in a notebook. It is a script in `src/`.
- No passwords or keys in a cell or in its output.

## Versions

Pin the package versions with a lockfile and commit it. Say in the README which Python version the project needs.

Common free tools are uv (packages and lockfile), Ruff (linting, also in notebooks) and pytest (tests). Use what the project already has, and don't install any of them without asking.

## An app with a model inside

Many "ML projects" are a web project with a model file.

- Load the model once, when the server starts, and never on each request.
- The app prepares its input with the same code as the training. Import that code instead of writing it twice.
- Validate the input before it goes to the model: type, size and range.
- Keep the model's version next to its file, and say on the page that the answer can be wrong.
- Never load a model file from someone you don't trust. Formats such as `.pkl` can run arbitrary code.

## What this doesn't cover

Projects that call an LLM, such as a chatbot. Say so, and read the official docs of the service.

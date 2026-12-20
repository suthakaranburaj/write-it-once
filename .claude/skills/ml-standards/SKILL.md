---
name: ml-standards
description: "Rules for machine learning projects: folders, data sets, seeds, splits, honest scores, notebooks, and a model inside an app. Use when work touches training, data, notebooks or a model file."
---

# Machine learning

## Where things go

- `data/`: the data sets. Git has to ignore it, with the line `/data/` in `.gitignore`.
- `models/`: what the training writes, such as `.pkl`, `.pt` or `.onnx` files. Git has to ignore it too: `/models/`.
- `notebooks/`: for trying things and looking at data.
- `src/`: code that is used a second time. A notebook imports it from there and has no copy.
- `results/`: scores and charts. Only a script writes there, and never a hand. Git keeps it.
- `DATA.md`: where the data comes from.

GitHub refuses files over 100 MiB, and a file that was committed once stays in the history. So see to both lines before the first commit. The README says where to get the data sets and the trained model.

## `DATA.md`

Five things for each data set: its name, the link, the licence, the date when it was fetched, and how it was split. No licence found? Write that, and tell the user to ask the guide before they hand it in.

## Honest results

1. **Set the seed** for everything that uses chance, and write it into the results file.
2. **Split first, prepare after.** Scaling, filling gaps, choosing columns and adding rows learn from the training part only. Otherwise the test part is already known, and the score is too good.
3. **Keep together what belongs together.** Two pictures of the same person, or copies of the same row, are never on both sides. With data over time, the test part is the latest.
4. **Choose with the validation part.** The test set is used once, at the end.
5. **Never change the test data or the scoring code to get a better score.** A low score is a result. Say what it may come from.
6. **Every number in a report is copied from a file in `results/`.** One command writes that file, with the scores, the seed, the date, the size of each part and the settings.

A score looks very good? Look for a mistake first: a column that gives the answer away, or rows that are on both sides.

## Notebooks

- A notebook runs from top to bottom in a fresh session. Restart it and run all before you say that it works.
- It holds no training that a report needs. That is a script in `src/`.
- No passwords or keys in a cell, and none in the output of a cell.

## Versions

Write down the package versions with a lock file and commit it. Say in the README which Python version it needs.

Usual free tools are uv (packages and lock file), Ruff (checks code, also in notebooks) and pytest (tests). Use what the project has already. Don't install one of them without asking.

## An app with a model inside

Many "ML projects" are a web project with a model file.

- Load the model once, when the server starts. Never load it on each request.
- The app prepares an input with the same code as the training. Import it, and don't write it twice.
- Check the input before it goes to the model: the type, the size and the range.
- Keep the version of the model beside its file, and say on the page that the answer can be wrong.
- Never load a model file from somebody you don't trust. Formats such as `.pkl` can run any code.

## What this doesn't cover

Projects that call an LLM, such as a chat bot. Say so, and look at the official docs of the service.

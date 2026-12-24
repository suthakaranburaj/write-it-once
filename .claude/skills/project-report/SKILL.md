---
name: project-report
description: "Writes the college report from the real code, with diagrams and the API list. Use when the user asks for a project report, college documentation or a synopsis."
---

# Write the project report

The report describes what is really there. You write the parts that the code proves, and the user writes what only they know.

## 1. Ask first, one question at a time

1. The names for the title page, and the name of the college.
2. The name of the guide.
3. The college's template. If there is one, keep its chapters and their order. Otherwise use `outline.md`.
4. The citation style that the college wants, such as IEEE or APA.
5. The plagiarism limit, in percent.

If the user doesn't know something yet, write for example `[TO DO: name of the guide]` there and go on. Never guess.

## 2. Read the project

Read the code and not only the README, which can be out of date. Note where each fact comes from while you read: the parts, the main path of a user, the tables, the routes, the commands, the tests.

## 3. Write `docs/report.md`

Write in plain words and short sentences, about this project only. No sales language.

- **Every table, path and number has its source file next to it**, such as "(from `src/models/user.py`)". The user removes these at the end, after the guide has seen them.
- **The API list** comes from the routes in the code: the method, the path, what it does and what it needs. Leave it out if the project has no API.
- **How to run it:** only commands that you ran yourself in this project.
- **What was tested:** run the tests and give the real result with the date. If the project has no tests, say so, and list what was tried by hand.
- **Results:** a score needs a file that a script wrote, such as one in `results/`. Without such a file, write `[TO DO: run the evaluation]`, even when the user tells you the number.

## 4. Diagrams

Write them as Mermaid text, and only with `flowchart` and `sequenceDiagram`, because every viewer renders these. Three are enough:

| Diagram | Type | Comes from |
|---|---|---|
| The database: each table with its main fields, and the links | `flowchart` | the schema or the models |
| The main path: from the user to the stored data and back | `sequenceDiagram` | the files on that path |
| The parts of the project, and which part uses which | `flowchart` | the folders and their imports |

Name the source file under each diagram. Every box is something that exists in the code.

## 5. Sources

The list of references contains only:

- sources that the user gives you
- packages and data sets that the project really uses, with version and URL

Never make up a source, and never add one from memory. If a book or paper would fit, only suggest it to the user in the chat: "Look for a paper about this."

## 6. What the user writes

The introduction, the related work and the conclusion belong to the user. For each one, give the headings and three to five notes with questions, such as "Why did you pick this topic?" Write no finished text there.

## 7. The part "AI tools used"

Always include it. Say which tools helped and what they did, for example "wrote parts of the code, which we read and tested". Ask the user, and don't play it down. Add this note next to it: `[TO DO: check the rule of the college about AI tools]`.

## 8. At the end

1. Check again: does every table, path, command and number in the report exist in the project?
2. List every `[TO DO: ...]` for the user.
3. Say that only the college's own software can measure plagiarism, and that you did not.

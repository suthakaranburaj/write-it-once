---
name: project-report
description: "Writes the college report from the real code, with diagrams and the API list. Use when the user asks for a project report, college documentation or a synopsis."
---

# Write the project report

The report tells what is really there. You write the parts that the code proves. The user writes what only they know.

## 1. Ask first, one question at a time

1. The names for the first page, and the name of the college.
2. The name of the guide.
3. The template of the college. With one, keep its chapters and their order. Without one, take `outline.md`.
4. The way of writing references that the college wants, such as IEEE or APA.
5. The limit for copied text, in percent.

The user doesn't know something yet? Write `[TO DO: name of the guide]` there and go on. Never guess.

## 2. Read the project

Read the code and not only the README, because the README can be old. Write down where each fact comes from while you read: the parts, the main path of a user, the tables, the routes, the commands, the tests.

## 3. Write `docs/report.md`

Write in plain words, in short sentences, about this project only. No sales words.

- **Every table, path and number has its source file beside it**, such as "(from `src/models/user.py`)". The user takes these out at the end, after the guide has seen them.
- **The API list** comes from the routes in the code: the method, the path, what it does and what it needs. Leave it out when the project has no API.
- **How to run it:** only commands that you ran yourself in this project.
- **What was tested:** run the tests and give the real result with the date. A project without tests says so, and lists what was tried by hand.
- **Results:** a score needs a file that a script wrote, such as one in `results/`. Without such a file, write `[TO DO: run the evaluation]`, also when the user tells you the number.

## 4. Diagrams

Write them as Mermaid text, and only with `flowchart` and `sequenceDiagram`, because these draw in every viewer. Three are enough:

| Diagram | Type | Comes from |
|---|---|---|
| The database: each table with its main fields, and the links | `flowchart` | the schema or the models |
| The main path: from the user to the stored data and back | `sequenceDiagram` | the files on that path |
| The parts of the project, and who uses whom | `flowchart` | the folders and their imports |

Under each one stands the file it comes from. Every box is a thing that exists in the code.

## 5. Sources

The list of references holds only:

- sources that the user gives you
- packages and data sets that the project really uses, with version and address

Never make up a source, and never add one from memory. A book or paper that would fit is at most a hint to the user, in the chat: "Look for a paper about this."

## 6. What the user writes

Introduction, earlier work and conclusion belong to the user. Give for each one the headings and three to five notes with questions, such as "Why did you pick this topic?" Write no finished text there.

## 7. The part "AI tools used"

Add it always. Say which tools helped and what they did, for example "wrote parts of the code, which we read and tested". Ask the user, and don't make it smaller than it was. Beside it goes this note: `[TO DO: check the rule of the college about AI tools]`.

## 8. At the end

1. Compare again: does every table, path, command and number in the report exist in the project?
2. List every `[TO DO: ...]` for the user.
3. Say that only the college's own program can measure copied text, and that you did not.

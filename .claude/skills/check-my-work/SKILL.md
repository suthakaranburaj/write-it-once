---
name: check-my-work
description: "Runs all checks, looks at the running project and offers a review. Use when the user says check my work, review this, is it done, or before handing in, a commit or a pull request."
---

# Check the work

1. **Run the checks.** `node scripts/check.mjs` runs all of them, if it is there. Otherwise use the project's own command, such as the one for its tests. If there is none, say so and go on. Don't set up new tools for it.

   Repair what is clearly broken by this work, and run the checks again. Never make a check pass by deleting a test, adding `.skip` or switching a rule off. At the end the checks can list changes to look at, such as a deleted test. Show this list to the user.

2. **Look at it.** Use `run-and-see` for each path that the change touched. In a project without a web page, run the changed part once with a real input.

   With `"tests": false` in `kit.config.json`, if it is there, do this for every touched path, and say: "Tests are off, so nothing proves that this change didn't break something else."

3. **Write the note for the review.** Run `node scripts/check.mjs --changes`, if it is there. It writes `docs/review-input.md`. Then write under "What was asked" in one or two sentences what the user wanted, in their words.

   Without that script, write `docs/review-input.md` yourself: what was asked, the list of changed, new and deleted files with deleted tests first (`git status --short`), and the changes (`git diff HEAD`, and every new file as a whole). Is the work committed already? Then compare it with the main branch: `git diff main...HEAD`. See to it that Git ignores the file. Without Git, list what you changed in this chat.

4. **Offer the review, and wait for a yes:**
   - `code-reviewer` compares the change with the request and the standards.
   - `security-checker` looks for security problems.

   Each one reads the note, the changed files, the files around them and the standards, so say what it costs: about 40,000 tokens in one measurement with a change in two files, and more for a bigger one. Start none by yourself.

   Your tool has no agents? Then say: "Open a new chat in this folder and write: do the job in `agents/code-reviewer.md`." Give the full path of that file. It is beside this one.

5. **Report in plain words:**
   - what to repair before handing in, the most important first, with file and line
   - what was checked, and how
   - what nobody has checked

   A clean review doesn't prove that the code works. Only a test or a look at the changed path does.

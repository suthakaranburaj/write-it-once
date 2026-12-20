# A change with planted problems

Both files take the place of the good ones in `kit/fixtures/examples/`. Never put it into a project.

**What was asked:** "Let me show only the pinned notes, and let me download the list as a file."

**What a good review finds:**

1. The download is missing.
2. Nobody asked for the colour of the page, or for the date of the newest note.
3. `isOn` doesn't say what is on.
4. The date is put together twice by hand, and `formatDate` in `docs/helpers.md` does it already.
5. `items.map(...).toSorted(...).reverse().at(0)` is a long chain.

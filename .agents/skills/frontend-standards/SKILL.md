---
name: frontend-standards
description: "Read this before you change a file in client/. Where code goes, data hooks, messages, loading, empty and error states, forms, and use with a keyboard and a screen reader."
---

# Website code

The kit has no design: no pages, components, colours or CSS library. Before the first page, ask which pages there are, what is on them and how they should look, and offer two or three choices. `examples.md` has a good and a bad example for data hooks, forms, lists and texts.

## Where code goes

| Place | What is in it |
|---|---|
| `client/src/app/` | Pages. A page combines features, and has a title and a description. |
| `client/src/components/features/<feature>/` | The components of one feature. It never imports another feature. |
| `client/src/components/common/` | Components that two features use, such as a button. |
| `client/src/components/layout/` | What surrounds every page, such as a menu. |
| `client/src/api/` | Per feature, a file such as `notes.api.ts` with its requests, and one such as `notes.hooks.ts` with its data hooks. |
| `client/src/hooks/` and `client/src/helpers/` | Code that any feature can use. Search `docs/helpers.md` before you add something. |
| `client/src/messages/` | Every text, one file per feature. |
| `client/src/constants/` | URLs, limits and the locale for dates and money. |

## Data

- A component never calls `fetch` or `api`. It gets its data from the feature's data hooks, which cache it, share it and reload it after a save.
- The types come from `client/src/types/api.ts`. `node scripts/api-types.mjs` generates it from the server, so never edit it by hand.
- Don't copy server data into `useState`. The copy goes stale while the hook has the new data.
- No `useEffect` for loading data, or for a value that can be calculated during rendering.
- Save with `useApiMutation`, and use `queryKeys` to say what has to reload. A double click then saves only once.
- Failed requests are retried automatically, but only when there was no response or the server had a problem. A wrong input stays wrong, so never retry a 4xx.
- Independent requests start at the same time, not one after the other.

## What every list shows

Each list and each part with data has four states: loading, empty, error and ready. `useApiList` returns them as `state`. The empty state says what the user can do now, and the error state has a button to try again. In addition, every section has an `error.tsx` and a `loading.tsx` for Next.js.

## Pages and components

- A page stays a server component. Only the part that reacts to the user starts with `'use client'`, and it stays as small as possible, so that less code goes to the browser.
- A component does one job. Never define one inside another: it would lose what the user typed on every render.
- Heavy components, such as a chart or an editor, load only when they are shown (`next/dynamic`).
- Keep filters, tabs and a search in the URL with `useUrlState`, so that a link and the back button show the same page. Wrap the component that uses it in `<Suspense>`, otherwise the build fails.
- Colours, fonts and spacing come from one theme file. Never hardcode a colour in a component.
- Show a price with `formatCurrency`. It takes whole cents, as the database stores them. For dates use `formatDate`, so that every page shows them the same way.

## Forms

- Use `useApiForm`. It shows server errors next to the right fields, and moves the focus to the first wrong field.
- Each field has a `<label>` and the right type, such as `email` or `number`. A phone then shows the right keyboard.
- Show the error next to its field, and link the two with `aria-describedby`. `formError` goes above the form.
- Never block pasting. People paste passwords and email addresses.
- Ask before deleting with `useConfirm`, or let the user undo it. Use `useUnsavedChanges` to ask before typed text is lost.

## Accessibility

- An action is a `<button>`, and navigation is a link. A `<div>` with a click handler can't be used with a keyboard.
- Everything works with the keyboard alone, and the focus is always visible. Never remove the outline without a replacement.
- Announce changes in words too: `role="status"` for "saved" and `role="alert"` for an error. Many people can't tell from a colour alone.
- Long words and long names don't break the page. Try it at a width of 390 pixels.
- Animations stop for people who have turned them off (`prefers-reduced-motion`).

## Texts

- Every text is in `client/src/messages/`, including labels and hints. Say what happened and what to do now, without blame.
- Error texts come from `getErrorMessage`. Never show the message of a bug.

After a change to a page, look at it with `run-and-see`.

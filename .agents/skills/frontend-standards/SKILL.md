---
name: frontend-standards
description: "Read this before you change a file in client/. Where code goes, data hooks, messages, loading, empty and error states, forms, and use with a keyboard and a screen reader."
---

# Website code

The kit brings no design: no pages, components, colours or CSS library. So before the first page, ask which pages there are, what is on them and how they should look. Offer two or three choices. `examples.md` has a good and a bad example for data hooks, forms, lists and texts.

## Where code goes

| Place | What is in it |
|---|---|
| `client/src/app/` | Pages. A page puts features together, and has a title and a description. |
| `client/src/components/features/<feature>/` | The parts of one feature. It never knows another feature. |
| `client/src/components/common/` | Parts that two features use, such as a button. |
| `client/src/components/layout/` | What stands around every page, such as a menu. |
| `client/src/api/` | For each feature `notes.api.ts` with its requests, and `notes.hooks.ts` with its data hooks. |
| `client/src/hooks/` and `client/src/helpers/` | What every feature can use. Search `docs/helpers.md` before you write one. |
| `client/src/messages/` | Every text, one file for each feature. |
| `client/src/constants/` | Addresses, limits and the region for dates and money. |

## Data

- A component never calls `fetch` or `api`. It takes its data from the data hooks of the feature. They keep it, share it and load it again after a save.
- The types come from `client/src/types/api.ts`. `node scripts/api-types.mjs` writes it from the server, so never change it by hand.
- Don't copy data from the server into `useState`. The copy gets old while the hook has the new data.
- No `useEffect` for loading data, or for a value that can be calculated while the page is drawn.
- Save with `useApiMutation`, and say with `queryKeys` what has to load again. A double click then saves once.
- Failed requests are tried again by themselves, but only when no answer came or the server had a problem. A wrong input stays wrong, so never repeat a 4xx.
- Independent requests start at the same moment, and not one after the other.

## What every list shows

Each list and each part with data has four states: loading, empty, error and ready. `useApiList` gives them as `state`. The empty state says what the user can do now, and the error state has a button to try again. Next to them, every section has an `error.tsx` and a `loading.tsx` of Next.js.

## Pages and components

- A page stays a server component. Only the part that reacts to the user starts with `'use client'`, as small as possible. Less code then goes to the phone.
- A component does one job. Never define one inside another one: it would lose what the user typed on each change.
- Heavy parts, such as a chart or an editor, load only when they are shown (`next/dynamic`).
- Filters, tabs and a search are in the address, with `useUrlState`. Then a link and the back button show the same page. Put `<Suspense>` around the component that uses it, otherwise the build stops.
- Colours, fonts and spacing come from one theme file. Never type a colour into a component.
- Show a price with `formatCurrency`. It takes whole cents, as the database stores them. For dates use `formatDate`, so that every page shows them the same way.

## Forms

- Use `useApiForm`. It puts the errors of the server beside the right fields, and the first wrong field gets the focus.
- Each field has a `<label>` and the right type, such as `email` or `number`. A phone then shows the right keys.
- The error stands beside its field, and `aria-describedby` links the two. `formError` stands above the form.
- Never block pasting. People paste passwords and addresses.
- Ask before deleting with `useConfirm`, or let the user undo it. Ask with `useUnsavedChanges` before typed text gets lost.

## For everybody

- What does something is a `<button>`, and what leads somewhere is a link. A `<div>` with a click can't be used with a keyboard.
- Everything works with the keyboard alone, and one always sees where the focus is. Never remove the outline without another sign.
- Say changes in words too: `role="status"` for "saved" and `role="alert"` for an error. A colour alone says nothing to many people.
- Long words and long names don't break the page. Try it at 390 pixels width.
- Movement stops for people who turned it off (`prefers-reduced-motion`).

## Texts

- Every text is in `client/src/messages/`, also labels and hints. Say what happened and what to do now, without blame.
- The text of an error comes from `getErrorMessage`. Never show the text of a bug.

After a change to a page, look at it with `run-and-see`.

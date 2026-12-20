# Larger designs

Take only the part that the project needs.

## Roles and permissions

- Store them as data: `roles`, `permissions`, and a table that links the two. A person has one role or several.
- The code asks for a permission, such as `notes.delete`, and never for the name of a role. A new role then needs no new code.
- Check it on the server, in the service of the feature.
- Two or three fixed roles that never change? Then one column with a fixed list of values is enough.

## Notifications

- One shared row says what happened: the kind, the thing it is about, and the time.
- One row for each person says who gets it, with `read_at`. Empty means unread.
- The index is on the person and `read_at`, for the question "how many are unread?".
- Write them after the change is saved, and not inside of it. A notification that fails must not undo the change.

## Activity log

- Each row says who did what with which thing, and when. Keep the old and the new value only when somebody needs them.
- Rows are only ever added. Nobody changes or deletes one.
- Never store a password or another secret in it.
- It grows without end, so decide after how many months old rows go away.

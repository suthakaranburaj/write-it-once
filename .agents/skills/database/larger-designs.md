# Larger designs

Take only the part that the project needs.

## Roles and permissions

- Store them as data: `roles`, `permissions`, and a table that links the two. A person has one or more roles.
- The code asks for a permission, such as `notes.delete`, and never for the name of a role. A new role then needs no new code.
- Check it on the server, in the service of the feature.
- For two or three fixed roles that never change, one column with a fixed list of values is enough.

## Notifications

- One shared row says what happened: the type, the thing it is about, and the time.
- One row for each person says who gets it, with `read_at`. Empty means unread.
- The index covers the person and `read_at`, to answer "how many are unread?".
- Write them after the change is saved, not in the same transaction. A notification that fails must not undo the change.

## Activity log

- Each row says who did what to which thing, and when. Keep the old and the new value only when somebody needs them.
- Rows are only ever added. Nobody changes or deletes one.
- Never store a password or another secret in it.
- It grows forever, so decide after how many months old rows are deleted.

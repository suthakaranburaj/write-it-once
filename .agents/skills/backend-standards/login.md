# Login rules

The kit has no login. These rules count when a student asks for one.

- Use a well-known library or a login service before you write your own. Ask which one, and write the reason into `docs/decisions/`.
- Hash passwords with argon2id or bcrypt. Never store, log or send back a password.
- Keep the login in a cookie with `httpOnly`, `secure` and `sameSite`, and never in the browser's local storage. Any script on the page can read the local storage.
- Signing out ends the login on the server too. Deleting the cookie is not enough.
- Limit wrong tries. The message never says whether the email or the password was wrong, because that tells a stranger who has an account.
- Check on the server, in every request, whether this person may read or change this record. Hiding a button is not enough.
- With users come `created_by`, the answers 401 and 403, and a test with a second user who must not see the data of the first one.
- Signing in and signing out both empty the data that the website has stored.
- The stored request keys in `server/src/middleware/prevent-duplicate.ts` then need the id of the user as well. Otherwise one user could get the answer of another one.
- Secrets of the login go into `.env`. Name the line in the chat, and the user types the value there.

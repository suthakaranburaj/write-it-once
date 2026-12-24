# Login rules

The kit has no login. These rules apply when the user asks for one.

- Use a well-known library or a login service before you write your own. Ask which one, and record the reason in `docs/decisions/`.
- Hash passwords with argon2id or bcrypt. Never store, log or send back a password.
- Keep the login in a cookie with `httpOnly`, `secure` and `sameSite`, and never in the browser's local storage, which any script on the page can read.
- Signing out ends the session on the server too. Deleting the cookie is not enough.
- Limit failed attempts. The message never says whether the email or the password was wrong, because that would tell a stranger who has an account.
- Check on the server, in every request, whether this person may read or change this record. Hiding a button is not enough.
- Users bring `created_by`, the status codes 401 and 403, and a test with a second user who must not see the first user's data.
- Signing in and signing out both clear the data that the website has cached.
- The stored request keys in `server/src/middleware/prevent-duplicate.ts` then need the user's id as well. Otherwise one user could get another user's response.
- The login's secrets go into `.env`. Name the line in the chat, and the user types the value into the file.

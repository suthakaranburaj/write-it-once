# Security

To report a vulnerability in the kit, use "Report a vulnerability" under "Security" on GitHub, not a public issue.

## OWASP Top 10:2025

The Top 10 is a list of common risks, not a standard, so no project can "pass" it. This is what the kit covers and what it leaves to you.

| Risk                           | What the kit does                                                                                                               | Left to you                    |
| ------------------------------ | ------------------------------------------------------------------------------------------------------------------------------- | ------------------------------ |
| A01 Broken access control      | There is no login, so nothing is private. The kit has rules for adding one. The server never fetches a URL that a visitor typed | Login, and who may see what    |
| A02 Security misconfiguration  | Security headers, an allowlist of websites that may call the server, settings validated at startup                              | The settings of your host      |
| A03 Software supply chain      | A lockfile, weekly updates from Dependabot, `npm audit`, skills only from official sources and pinned to a version              | Reading the updates            |
| A04 Cryptographic failures     | Secure random values, no secrets in code                                                                                        | Sensitive data in your project |
| A05 Injection                  | All input is validated, no SQL built from strings, no raw HTML, no MongoDB operators from a request                             | Your own SQL                   |
| A06 Insecure design            | Short decision records                                                                                                          | Thinking about misuse          |
| A07 Authentication failures    | No login. Rules for adding one                                                                                                  | Login                          |
| A08 Software or data integrity | A lockfile, checks on GitHub                                                                                                    | Protecting the main branch     |
| A09 Logging and alerting       | A log with an id for each request, without secrets                                                                              | Alerts when something breaks   |
| A10 Mishandled errors          | One central error handler, timeouts, a clean restart after a crash, tests with wrong input                                      | Edge cases of your own         |

## What leaves your computer

- Your AI tool sends what it reads to its provider. Some free models store it or train on it, so read the terms of the model you use.
- `.env` holds your passwords. The kit tells Claude Code and OpenCode not to read it. That is a strong hint, not a protection, because a script can still read the file. For Antigravity and Grok Build, the rule is only a sentence in `AGENTS.md`.
- `npx skills` sends anonymous usage data. Set `DISABLE_TELEMETRY` to 1 to turn that off.
- The kit itself sends nothing. It turns off the telemetry of Next.js and Scarf. The Prisma command line also sends some, which you can stop by setting `CHECKPOINT_DISABLE` to 1.

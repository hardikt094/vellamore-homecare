# AI Work Log

How AI coding agents were used on this project, what they did, and how their work was checked.

**Agent:** work the AI did. **Human:** the developer's decisions and review. **Checks:** commands actually run and their real results.

## Tools and models

| Tool                            | Model           | Used for                                         |
| ------------------------------- | --------------- | ------------------------------------------------ |
| Claude Code (VS Code extension) | Claude Opus 5.5 | Planning, implementation, running checks, review |

No AI feature is built into the app itself.

## Log

### 1. Planning

- **Agent:** Extracted the brief from the `.docx`, listed open questions and risks, and proposed a stack and folder structure.
- **Human:** Chose the stack and Turborepo, and chose **Prisma over the agent's Drizzle recommendation** (see the detailed section below). Agreed to keep the client's `.docx` out of the public repo.

> Prompt: "Plan the project structure, Before starting the project, I want you to thoroughly understand the project requirements and prepare a comprehensive, well-structured project plan.The plan should be professional, maintainable, and designed with scalability and future enhancements in mind. Make a solid plan"

### 2. Checking library versions

- **Agent:** Ran `npm view` for every package instead of relying on memory, and pinned versions to avoid three problems: TypeScript 7 is not supported by `typescript-eslint` (pinned 6.0), `eslint-plugin-jsx-a11y` stops at ESLint 9 (pinned 9), and Prisma's `latest` tag was a release candidate (pinned stable 7.10.1).

### 3. Scaffold, database, and API

- **Agent:** Built the monorepo, shared package, Prisma schema, seed, and API, running typecheck, lint, and tests before every commit. Read the installed Prisma type definitions instead of guessing.
- **Self-corrections from its own checks:** approved only the four packages pnpm 11 needed to build, enabled `allowImportingTsExtensions` for Prisma 7's generated imports, moved the Express type augmentation to the global namespace, and fixed an ESLint file pattern instead of disabling a rule.
- **Checks:** a curl smoke test covered login, a wrong password (401), household scoping, invalid input (400), a homeowner changing status (403), skipping a step (409), and history with actor names.

### 4. API tests, and proving they work

- **Agent:** Wrote 34 Supertest tests against a real SQLite database. All passed first time, so the agent removed the household filter and staff-only check to see if the tests would notice: 5 failed. All 34 passed once the code was restored.
- **Finding:** "Staff cannot create requests" still passed with the role check removed, because the service layer also refuses users without a household (intended defense in depth).
- **Limitation:** With SQLite, simultaneous updates run one after another, so the conditional-update `CONFLICT` branch is not directly tested.

### 5. Frontend

- **Agent:** Built the sign-in, list, form, and detail pages. Replaced `watch()` with `useWatch` after a lint warning. When a staff component test failed, found the test's fake API was wrong (it never saved the new status) and fixed the fake, not the app or the test's intent.

### 6. A supply-chain check the agent missed

- **What happened:** pnpm 11 blocks packages less than a day old and silently added exemptions for two brand-new releases the agent had pinned.
- **Agent:** Noticed the unexpected config change before committing, pinned the previous releases instead of keeping the exemptions, rebuilt the lockfile, and reran all checks. Lesson: "latest" is not automatically "safest".

### 7. A safety guard the agent respected

- Prisma refused to let the agent run `migrate reset --force` without user consent. The agent did not bypass it, and instead changed the end-to-end setup to delete only its own throwaway `e2e.db` and run `migrate deploy`. Tests never touch the developer's `dev.db`.

### 8. Visual review of screenshots

- **Agent:** Reviewed Playwright screenshots instead of trusting green tests, and found an unwanted focus box on the page heading on phones (global CSS overriding Tailwind's layered styles). Fixed it and confirmed in a new screenshot.

### 9. Independent agent review

- **Agent:** A separate review agent got the business rules and API code, but not the main agent's conclusions, and was asked for verified findings only. It found nothing serious, and these smaller issues:

| Finding                                     | Decision                                                                                                   | Verification                                     |
| ------------------------------------------- | ---------------------------------------------------------------------------------------------------------- | ------------------------------------------------ |
| Tokens logged by pino-http                  | **Accepted.** Authorization header redacted.                                                               | Reviewer traced the serializer source.           |
| Body-parser errors return 500               | **Accepted.** 4xx errors pass through, 413 has its own code.                                               | New test failed without the fix, passed with it. |
| `JWT_EXPIRES_IN` not validated              | **Accepted.** Validated at startup.                                                                        | Env schema rejects bad values.                   |
| Password has no max length                  | **Accepted.** Capped at 72. **Later reversed by the developer** (entry 12).                                | Shared schema.                                   |
| Token can't be revoked, unused `role` claim | **Changed.** Claim removed. Revocation not built (out of scope), documented in the README.                 | New test: a role change removes staff rights.    |
| Rate limit behind a proxy                   | **Rejected for now.** Depends on deployment. Documented as a known issue.                                  | Not applicable                                   |
| Untested behaviors                          | **Accepted.** 7 new tests (oversized body, bad auth headers, no household, role change, login rate limit). | 41 of 41 API tests pass.                         |

- **Self-correction:** The agent's new "role change" test fetched a fresh token after the change, so it did not test what it claimed. Fixed it to use the token issued while the user was still staff.

### 10. Self-registration (added scope)

- **Human:** Asked for a register page with no verification, and a plan before any code. Accepted two of the agent's three recommendations (a new household per registration, and the duplicate email message) and **changed one: users go to the sign-in page instead of being signed in automatically.** The endpoint returns no token as a result.
- **Agent:** 12 new API tests, including registering as `STAFF`, reusing Alice's address, and duplicate emails. Temporarily removed the email precheck to prove the database's unique index still catches duplicates.
- **Environment:** The developer's `pnpm dev` blocked a second Vite server. The agent left it running and used Vite's `--bypass-lock` flag for the test server only.
- **Checks:** 72 tests and 3 of 3 end-to-end tests pass, and new screenshots were reviewed.

### 11. Frontend structure refactor

- **Human review caught a real gap the agent missed:** `App.tsx` mixed routes, guards, layout, header, and sign-out, and the auth pages repeated the same shell.
- **Agent:** Split out layout, header, and form components, moved guards to `app/guards.tsx`, and added a `GuestOnly` guard. `App.tsx` now only declares routes.
- **Checks:** All existing tests passed unchanged, plus 7 new ones (79 in total). The 3 end-to-end tests pass, and screenshots show the same layout.

### 12. Seed, session cache, and validation fixes

- **Human:** Asked for three fixes, removal of unused code, and later **removal of the 72-character password cap** (reversing entry 9).
- **Agent:**
  - **Seed:** Seeding now only adds data. Deleting moved to a test-only function that refuses to run unless `NODE_ENV` is `test`.
  - **Session cache:** An expired session kept cached requests for the next user on that tab. The cache now clears whenever the user changes, and a late 401 from an old session can no longer sign out a new one.
  - **Validation:** Clearer messages and one shared email length limit.
  - **Password cap:** Flagged that bcrypt ignores everything after 72 bytes, so passwords are pre-hashed with SHA-256. Older hashes still work.
  - **Cleanup:** Removed one file and three unused exports.
- **Checks:** 15 new tests. The real seed ran twice against a throwaway database with no change on the second run. 94 tests pass (11 shared, 59 API, 24 web), and 3 of 3 end-to-end tests pass.

### 13. Pagination

- **Human:** Approved the agent's four-point plan (page numbers, page size 20, no seed change, no new index), then **changed the default page size to 5** so paging shows sooner. The agent made the tests read the size from the shared constant after three tests failed.
- **Agent:** One shared schema for `page` and `pageSize`. The API returns totals scoped to the household, with a stable order. The page number lives in the URL, a filter change resets to page 1, and focus and screen-reader announcements follow page changes.
- **Checks:** 20 new tests. 114 pass (14 shared, 71 API, 29 web), and 3 of 3 end-to-end tests pass.

## One suggestion explained in detail: ORM choice

The agent recommended **Drizzle** so each test file could use a fast in-memory database. The developer chose **Prisma**. The agent adapted: tests use a SQLite file built from the real migrations, reseeded before each test, with files run one at a time. A fresh clone passed all 56 tests at the time, and entry 4 shows the tests catch real access bugs. The cost is speed: the API suite takes about 20 seconds instead of a few.

## Summary: who did what

| Category                  | What                                                                                                                                                                                                                                                                                                                                                |
| ------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Agent work**            | All code, tests, configuration, and first drafts of the plan, emails, README, and this log. Ran every check before each commit, and made the commits during the build. The developer now commits by hand.                                                                                                                                           |
| **Agent review**          | A separate agent audited the API cold. The main agent reviewed screenshots and its own test code.                                                                                                                                                                                                                                                   |
| **Human decisions**       | Stack, Turborepo, **Prisma over Drizzle**, keeping the brief private, and the commit policy. Added self-registration (**sign-in afterwards, not auto sign-in**), the entry 12 fixes (including **removing the password cap**), and pagination.                                                                                                      |
| **Human review**          | Changed the ORM (entry 1), changed the registration plan (entry 10), and flagged the missing layout components (entry 11). Ran the app with `pnpm dev` and ran `pnpm test` on 2026-12-10 at 15:40 IST (79 tests, including all 53 API tests, passed). Opened another homeowner's request link while signed in as Alice and saw "Request not found." |
| **Tests actually run**    | `pnpm typecheck`, `pnpm lint`, `pnpm test` (114 passed now: 14 + 71 + 29), `pnpm test:e2e` (3 passed in Chrome), a curl smoke test, a fresh-clone setup test, three break-the-code checks, and GitHub Actions CI (passing on `main`). All on 2026-12-10, macOS, Node 22.23.2.                                                                       |
| **Remaining assumptions** | Priorities are Low, Medium, High, and Urgent. No cancel or edit after submitting. Complete is final. One homeowner per household in the seed. Runs locally only, with no deployment.                                                                                                                                                                |

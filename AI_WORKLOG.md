# AI Work Log

How AI coding agents were used on this project, what they did, and how their work was checked.

Legend for each entry:

- **Agent:** work the AI agent did
- **Human:** decisions and review by the developer
- **Checks:** commands actually run and their real results

## Tools and models

| Tool                            | Model           | Used for                                         |
| ------------------------------- | --------------- | ------------------------------------------------ |
| Claude Code (VS Code extension) | Claude Opus 5.5 | Planning, implementation, running checks, review |

No AI feature is built into the app itself.

## Log

### 1. Reading the brief and planning (planning)

- **Agent:** Extracted the brief from the `.docx`, summarized what to build, listed open questions and risks, and proposed a stack and folder structure.
- **Human:** Chose the stack hints (React, TypeScript, Zod, Zustand, React Hook Form, Tailwind, Express, SQLite, JWT) and Turborepo. **Changed one agent recommendation:** the agent recommended Drizzle ORM (faster in-memory test databases); the developer chose **Prisma** instead. The agent then adjusted the test plan to use a separate SQLite test file instead of an in-memory database.
- **Human:** Agreed to the agent's suggestion to keep the client's `.docx` out of the public repo.

Representative prompt:

> plan the project structure, what technology we are using for the frontend and backend and what libraries we will use in that ... will go with turbo mono repo? Is it correct? ... Do not start the implementation. Make a solid plan

Output excerpt:

> Yes, a monorepo is the right call. Turborepo is fine if you keep it minimal ... The frontend and backend share the same Zod schemas, types, and status rules.

### 2. Checking library versions before scaffolding (implementation)

- **Agent:** Ran `npm view` for every planned package before installing, instead of relying on memory. Found three compatibility problems and pinned versions to avoid them:
  - TypeScript `latest` is 7.0.2, but `typescript-eslint` requires `<6.1.0`. Pinned TypeScript 6.0.
  - `eslint-plugin-jsx-a11y` supports ESLint up to 9 only. Pinned ESLint 9.
  - Prisma's npm `latest` tag is `8.0.0-rc.42` (a release candidate). Pinned the stable 7.10.1.
- **Checks:** `npm view typescript-eslint peerDependencies` → `typescript: '>=4.8.4 <6.1.0'`; `npm view prisma dist-tags` → `latest: '8.0.0-rc.42'`, `prev: '7.10.1'`.

### 3. Scaffold, database, and API (implementation, agent edits code and runs checks)

- **Agent:** Created the monorepo, shared package, Prisma schema, seed, and API. Ran `pnpm typecheck`, `pnpm lint`, and `pnpm test` before every commit.
- **Agent self-corrections found by its own checks:**
  - pnpm 11 ignored the `onlyBuiltDependencies` setting, so Prisma and SQLite could not build. The agent read `pnpm approve-builds --help`, approved only the four known packages, and pnpm wrote the new `allowBuilds` setting.
  - Prisma 7 generates imports with `.ts` extensions. Fixed by enabling `allowImportingTsExtensions` in the API's tsconfig.
  - `tsc` rejected the Express type augmentation because pnpm's strict layout hides `express-serve-static-core`. Switched to the global `Express.Request` namespace.
  - ESLint flagged `console` in a `.mjs` script. Fixed the ESLint file pattern rather than disabling the rule.
- **Agent read the real library APIs** instead of guessing: inspected the installed `@prisma/config` and `@prisma/adapter-better-sqlite3` type definitions before writing `prisma.config.ts` and the client setup.
- **Checks (curl smoke test against the running server):** valid login OK, wrong password 401, Alice sees 2 requests and staff sees 3, invalid create returns 400 with field messages, homeowner status change 403, skipping New → Complete returns 409, advancing records both history events with actor names.

### 4. API tests and proving they work (testing)

- **Agent:** Wrote 34 Supertest tests against a real SQLite database built from the migrations. All 34 passed on the first run.
- **Agent, verification:** A suite that passes first time might pass for the wrong reason. The agent deliberately broke the code (removed the household filter and the staff-only check) and reran the suite:

  ```
  × a homeowner's list only contains their own household's requests
  × another household's request returns 404, the same as a missing one
  × the status filter cannot be used to see other households
  × a homeowner cannot change the status of their own request
  × uses the role from the database, not the token
  Tests  5 failed | 29 passed (34)
  ```

  After restoring the code: `Tests  34 passed (34)`.

- **Finding from that check:** "staff cannot create requests" still passed with the role check removed, because the service layer also refuses users without a household. This is intentional defense in depth.
- **Honest limitation:** The "two simultaneous updates" test proves only one update wins. With SQLite, transactions run one after another, so the second request is rejected by the transition rule (409 `INVALID_TRANSITION`), not by the conditional-update branch (409 `CONFLICT`). That branch is there for databases with real concurrency and is not directly exercised by a test.

### 5. Frontend (implementation)

- **Agent:** Built the sign-in, list, form, and detail pages, then ran typecheck, lint, and build.
- **Agent self-correction from lint:** ESLint's React Compiler rule flagged React Hook Form's `watch()` as incompatible. Replaced it with `useWatch`, the library's recommended alternative.
- **Agent self-correction from a failing test:** The staff "move to next status" component test failed. The agent diagnosed that the app was right and the test's fake API was wrong: after a status change, the app correctly refetches, but the fake always returned the original "New" request. Fixed the fake to keep state like a real server, rather than weakening the test or the app.

### 6. A supply-chain safety check the agent had missed (correction)

- **What happened:** The agent pinned the newest versions of every package. pnpm 11's supply-chain policy blocks versions less than a day old, and it silently added exemptions for `react-router@8.5.4` and `@hookform/resolvers@7.0.13`, both published the day before.
- **Agent:** Noticed an unexpected change to `pnpm-workspace.yaml` before committing, investigated it, and checked publish dates with `npm view ... time`. Rather than keep the exemptions, it pinned the previous releases (8.5.3 and 7.0.12), read `pnpm clean --help` before running it, and rebuilt the lockfile from a fresh resolution. Then it reran all checks.
- **Lesson:** "Latest" is not automatically "safest". The original version check (entry 2) looked at compatibility but not release age.

### 7. A safety guard the agent respected (judgment)

- **What happened:** The first Playwright setup used `prisma migrate reset --force` to prepare its database. Prisma detected an AI agent and refused, asking for the user's explicit consent before a destructive database action.
- **Agent decision:** Did not bypass the guard. The target was a throwaway `e2e.db`, but the better design was non-destructive anyway: the e2e setup now deletes only its own `e2e.db` file and applies migrations with `prisma migrate deploy`, the same approach the API tests use. The developer's `dev.db` is never touched by tests.

### 8. Visual review of screenshots (verification)

- **Agent:** Had the Playwright test save screenshots, then looked at them rather than trusting green tests.
- **Bug found:** On the phone screenshot, the page heading showed a green focus box. The page moves focus to the heading for screen readers, and the global `:focus-visible` style (unlayered CSS) was overriding Tailwind v4's layered `outline-none`.
- **Fix:** Moved the rule into `@layer base` and excluded `tabindex="-1"` elements. Reran the e2e test and confirmed in the new screenshot that the box was gone.

### 9. Independent agent review (review)

- **Agent:** A separate review agent was given the business rules and the API code, but not the main agent's own conclusions, and asked for verified findings only.

  Prompt excerpt:

  > Look for: ways a homeowner could read or change another household's data, ways a non-staff user could change status, ways to skip or reverse a status, missing audit rows, information leaks ... Only report things you have verified by reading the code; say explicitly if something is a guess.

  Output excerpt:

  > I found nothing serious. The core business rules are enforced correctly ...
  >
  > 1. **Bearer tokens are written to the logs (medium).** app.ts:30 uses `pinoHttp()` with no redaction ...

- **What happened to each finding:**

  | Finding                                     | Decision                                                                                                                                   | Verification                                                                           |
  | ------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------- |
  | Tokens logged by pino-http                  | **Accepted.** Redacted `req.headers.authorization`.                                                                                        | Reviewer traced the serializer source. Fix is a one-line config change.                |
  | Body-parser errors return 500               | **Accepted.** 4xx errors pass through, and 413 has its own code.                                                                           | New test. **Without the fix it failed** (server returned 500). With the fix it passed. |
  | `JWT_EXPIRES_IN` not validated              | **Accepted.** Must be a number plus s, m, h, or d.                                                                                         | Env schema rejects bad values at startup.                                              |
  | Password has no max length                  | **Accepted.** Capped at 72 (bcrypt's limit). **Later reversed by the developer** (entry 12).                                               | Shared schema, used by both UI and API.                                                |
  | Token can't be revoked, unused `role` claim | **Changed.** Removed the misleading claim, but revocation was **not** built (out of scope for a demo). Documented in the README.           | New test: a role change in the database removes staff rights from an existing token.   |
  | Rate limit behind a proxy                   | **Rejected for now.** It depends on deployment, and there is none. Documented as a known issue.                                            | Not applicable                                                                         |
  | Untested behaviors                          | **Accepted.** Added 7 tests: oversized body, 3 malformed auth headers, homeowner without a household, role change, login rate limit (429). | 41 of 41 API tests pass.                                                               |

- **Agent self-correction while adding those tests:** Reading its own new test back, the agent saw that the "role change" test requested a fresh token _after_ the change, so it did not test what its comment claimed. Fixed it to use the token issued while the user was still staff.

### 10. Self-registration, added after delivery (planning, implementation, testing)

- **Human:** Asked for a register page so anyone can sign up as a homeowner, with no verification flow, and asked for a plan to approve before any code.
- **Agent:** Proposed a plan with three open decisions and a recommendation for each. **The developer accepted two and changed one:**

  | Decision                 | Agent recommended                                                                | Developer chose                   |
  | ------------------------ | -------------------------------------------------------------------------------- | --------------------------------- |
  | Household for a new user | A new household per registration (typing an existing address must never join it) | Same                              |
  | After registering        | Sign in automatically                                                            | **Send them to the sign-in page** |
  | Duplicate email          | "An account with this email already exists"                                      | Same                              |

  Because of the developer's change, the agent made the endpoint return `201 { user }` with **no token**, and the sign-in page now shows a confirmation, fills in the email, and puts the cursor in the password field.

- **Agent, verification:** 12 new API tests, including a client trying to register as `STAFF`, typing Alice's exact address (gets a separate, empty household), case-insensitive duplicate emails, and two simultaneous signups with the same email. To prove the database's unique index works as the last line of defense (not just the email precheck), the agent temporarily **removed the precheck**: all 12 still passed, so the Prisma `P2002` fallback works through the SQLite adapter.
- **Agent, environment issue found:** The e2e run failed because Vite 8 refuses a second dev server for the same project, and the developer had `pnpm dev` running. The agent confirmed from the process start time that it was the developer's server, **left it running**, read Vite's source to find the supported `--bypass-lock` flag, and used it only for the test server on its own port.
- **Checks:** 72 unit, API, and component tests pass, 3 of 3 end-to-end tests pass in Chrome, and screenshots `5-register-email-taken.png` and `6-registered-sign-in.png` were reviewed.

### 11. Frontend structure refactor (human review, agent implementation)

- **Human review caught it:** The developer reviewed the UI code and asked why there was no separate header or layout component. **This was a real gap the agent had missed.** `App.tsx` mixed routes, two route guards, the page layout, the header, and sign-out logic. The sign-in and register pages also repeated the same card shell and logo, and each had its own "already signed in" redirect.
- **Agent:** Confirmed the problem, then split out `AppLayout`, `AppHeader`, `AuthLayout`, `BrandLogo`, and `SkipLink`, moved `TextField` to a shared `components/form` folder, split `ui.tsx` into one file per component (with an index, so existing imports kept working), moved guards to `app/guards.tsx`, and replaced the per-page redirects with a `GuestOnly` route guard. `App.tsx` now only declares routes.
- **Verification that nothing changed for users:** All existing tests passed unchanged. 7 new tests cover the header, sign-out (session ended, cached data cleared), and all three guards. All 3 end-to-end tests pass in Chrome, and the regenerated screenshots were compared with the previous ones: same layout.
- **Checks:** 79 unit, component, and API tests pass, 3 of 3 end-to-end tests pass, and typecheck and lint are clean.

### 12. Seed, session cache, and validation fixes (human request, agent implementation)

- **Human:** Asked for three fixes: the seed was destructive, the browser kept a session's cached data, and the shared schemas had minor validation gaps. Also asked to remove unused files and variables. In a follow-up, **asked to remove the 72-character password cap**, reversing the decision in entry 9.
- **Agent, seed:** `pnpm db:setup` deleted every row before seeding, so re-running it erased registered accounts, and nothing stopped it running against any database. Seeding now only adds data, in one transaction, and the seed script skips it if the demo accounts exist. Deleting moved to a separate `resetDatabase` used only by the API tests, which refuses to run unless `NODE_ENV` is `test`.
- **Agent, session cache:** When a session expired (401), the app signed the user out but kept their cached requests, so the next person to sign in on that tab could see them. Only the Sign out button cleared the cache. The query client now lives in `lib/query-client.ts` and clears its cache whenever the signed-in user changes. The agent also found that a late 401 from an earlier session could sign out a user who had just signed in, and limited the sign-out to the session that made the call.
- **Agent, validation:** The sign-in email gained the same 254-character limit as registration (one shared definition), and missing sign-in fields, a missing password confirmation, and an unknown status filter now get plain messages instead of Zod's generic ones.
- **Agent, password cap removed:** Removing the cap alone would have been unsafe: bcrypt ignores everything after the first 72 bytes, so two long passwords with the same start would both work. The agent raised this and pre-hashed passwords with SHA-256 before bcrypt, so every character counts. Accounts with older hashes still sign in. The 20 KB request body limit still bounds input size.
- **Agent, cleanup:** Deleted `use-sign-out.ts` (its job moved to the query client) and three exports nothing used (`roleSchema`, `UpdateStatusInput`, `ListRequestsQuery`).
- **Verification:** 15 new tests: 4 for seed safety (including running the delete step with `NODE_ENV` set to `development` and `production`), 3 for the API client's session handling, 5 for the shared schemas, and 3 for long, multibyte, and older-format passwords. The real seed command was run twice against a throwaway database: the second run changed nothing.
- **Checks:** `pnpm typecheck` and `pnpm lint` pass in 3 of 3 packages. `pnpm test`: 94 passed (11 shared, 59 API, 24 web). `pnpm test:e2e`: 3 of 3 passed in Chrome.

### 13. Pagination (planning, human approval, implementation)

- **Human:** Asked for pagination, with a plan to approve before any code. Asked that the time estimate stay unchanged.
- **Agent:** Proposed a plan with four decisions and a recommendation for each. **The developer accepted all four:** page numbers (Previous and Next with "Page X of Y") instead of "Load more", a fixed page size of 20 (the API accepts up to 50), no change to the demo seed, and no new database index for now. **The developer later changed the default page size from 20 to 5**, so paging shows up sooner. The agent then made the API tests derive their expected totals from the shared constant, after three tests that assumed 20 failed.
- **Agent, implementation:** `page` and `pageSize` were added to the shared list schema, so the API and the page use one definition. The API returns `{ requests, page, pageSize, total, totalPages }`, reading the count and the page in one transaction with the same household scope. Rows are ordered by created date with the id as a tie-breaker, because seeded rows can share a timestamp. On the web, the page lives in the URL next to the filter, a filter change goes back to page 1, focus returns to the heading after a page change, the live region reads "Showing 21–40 of 45 requests", and a link past the last page shows the last page instead.
- **Verification:** 20 new tests:
  - 12 API: page sizes, every request seen exactly once across pages with equal timestamps, the filter and paging together, a homeowner's total excluding other households, a page past the end, and 6 invalid values
  - 5 web: controls hidden for one page, Next with focus, Next disabled on the last page, filter reset, and a link past the end
  - 3 shared schema
- **Checks:** `pnpm typecheck` and `pnpm lint` pass in 3 of 3 packages. `pnpm test`: 114 passed (14 shared, 71 API, 29 web). `pnpm test:e2e`: 3 of 3 passed in Chrome, unchanged.

## One suggestion explained in detail: ORM choice (changed by the developer)

The agent recommended **Drizzle**, because tests could use an in-memory SQLite database per test file. The developer chose **Prisma**. The agent accepted that and adapted: tests use a SQLite file rebuilt from the real migrations before the run, reseeded before each test, with test files run one at a time. **Verification:** the full suite runs from a fresh clone (`pnpm install`, `pnpm db:setup`, `pnpm test`: 56 passed). The deliberate break-the-code check in entry 4 shows the tests catch real access bugs. The cost is speed: the API suite takes about 20 seconds instead of a few.

## Summary: who did what

| Category                  | What                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| ------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Agent work**            | All code, tests, configuration, and first drafts of the plan, emails, README, and this log. Ran every check before each commit and made the commits during the build. The developer now makes all commits by hand.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| **Agent review**          | A separate review agent audited the API cold. The main agent also reviewed screenshots and its own test code.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| **Human decisions**       | Adding self-registration, with **sign-in afterwards instead of the agent's auto sign-in recommendation**. Requesting the seed, session-cache, and validation fixes, and **removing the 72-character password cap** (entry 12). Adding pagination and approving its plan (entry 13). Stack (React, TypeScript, Zod, Zustand, React Hook Form, Tailwind, Express, SQLite, JWT), Turborepo, **Prisma over the agent's Drizzle recommendation**, keeping the client brief out of the public repo, the commit policy (first the agent committed after each green step, then the developer took over all commits and pushes), and approving the kickoff plan.                                                                                                                                                                       |
| **Human review**          | I reviewed the agent's stack plan and changed the ORM from Drizzle to Prisma (entry 1). Before any registration code was written, I reviewed the plan, approved two of the agent's three recommendations, and changed one: users sign in after registering instead of being signed in automatically (entry 10). I reviewed the frontend code and flagged that the header and layout were not separate components, which led to the refactor (entry 11). I ran the app locally with `pnpm dev` during the build. I ran `pnpm test` myself on 2026-12-10 at 15:40 IST: all 3 packages passed (79 tests, including all 53 API tests). I also tested access by hand in the browser: I copied a request link from one homeowner's account and opened it while signed in as Alice. The app showed "Request not found," as expected. |
| **Tests actually run**    | `pnpm typecheck`, `pnpm lint`, `pnpm test` (14 + 71 + 29 = 114 passed now; 94 before pagination, 79 before entry 12, 56 before registration), `pnpm test:e2e` (3 passed in Chrome), a curl smoke test of the running API, a fresh-clone setup test, three deliberate break-the-code checks, and GitHub Actions CI (passing on `main`). All on 2026-12-10, macOS, Node 22.23.2.                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| **Remaining assumptions** | Priority levels are Low, Medium, High, and Urgent. No cancel or edit after submitting. Complete is final. One homeowner per household in the seed data. No deployment: the app runs locally only. The repository is on GitHub, and CI passes on `main`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |

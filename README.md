# Vellamore Home Requests

A small app where homeowners ask for help with their home and follow progress, and Vellamore staff review every request and move it forward: **New → In progress → Complete**. Every status change records who made it and when.

This is a fictional assessment project. All data is synthetic.

![Staff view of a completed request](docs/screenshots/3-staff-detail-complete.png)

## Quick start

Requirements: **Node.js 22.22 or newer** and **pnpm 11** (`corepack enable` installs the pinned version).

```bash
pnpm install       # install everything (also generates the Prisma client)
pnpm db:setup      # create apps/api/.env, build the SQLite database, add demo data
pnpm dev           # API on http://localhost:4000, web app on http://localhost:5173
```

Open http://localhost:5173 and sign in with a demo account (the sign-in page has buttons that fill these in), or choose **Create an account** to register as a new homeowner.

| Account                            | Email               | Password       | Can do                                   |
| ---------------------------------- | ------------------- | -------------- | ---------------------------------------- |
| Alice, homeowner (12 Maple Street) | `alice@example.com` | `Password123!` | Create and view her household's requests |
| Bob, homeowner (48 Oak Avenue)     | `bob@example.com`   | `Password123!` | Create and view his household's requests |
| Sam, staff                         | `staff@example.com` | `Password123!` | View all requests and change status      |

To start over with fresh demo data: `pnpm db:reset`.

## Tests

```bash
pnpm test          # shared rules, API, and web component tests (79 tests)
pnpm test:e2e      # Playwright end-to-end tests in Google Chrome (3 tests)
pnpm typecheck     # TypeScript, all packages
pnpm lint          # ESLint, including accessibility rules
```

`pnpm test:e2e` needs Google Chrome installed. It starts its own API and web server on ports 4100 and 5180 with a separate throwaway database, so it never touches your demo data.

### Actual results (2026-12-10, macOS, Node 22.23.2)

| Suite                                                                   | Result                           |
| ----------------------------------------------------------------------- | -------------------------------- |
| Shared status rules and schemas                                         | 5 passed (5)                     |
| API: workflow, validation, transitions, access, hardening, registration | 53 passed (53) in 6 files        |
| Web components, layout, and route guards                                | 21 passed (21) in 4 files        |
| End-to-end (real Chrome, real API and database)                         | 3 passed (3)                     |
| `pnpm typecheck` / `pnpm lint`                                          | 3 of 3 packages pass, 0 warnings |

How the brief's required checks map to tests:

| Required                      | Where                                                                                                   |
| ----------------------------- | ------------------------------------------------------------------------------------------------------- |
| Complete workflow             | `apps/api/test/workflow.test.ts` and `apps/web/e2e/workflow.spec.ts`                                    |
| Invalid input                 | `apps/api/test/validation.test.ts` (11 cases) and `RequestForm.test.tsx`                                |
| Invalid status transitions    | `apps/api/test/transitions.test.ts`: all 7 invalid moves return 409 and change nothing                  |
| Cross-household access denial | `apps/api/test/access.test.ts` and the end-to-end test (direct link returns "not found")                |
| Staff-only updates            | `apps/api/test/access.test.ts` and `hardening.test.ts` (a role change takes effect on the next request) |
| Registration (added scope)    | `apps/api/test/register.test.ts`, `RegisterPage.test.tsx`, and the end-to-end registration test         |

To confirm the access tests really protect the rules, the household filter and the staff-only check were temporarily removed: 5 tests failed, then all passed again once the code was restored. See [AI_WORKLOG.md](AI_WORKLOG.md).

## How it's built

A pnpm + Turborepo monorepo with three packages:

```
apps/api          Express 5 API, Prisma 7, SQLite
apps/web          React 19 + TypeScript (Vite), Tailwind CSS v4
packages/shared   Zod schemas, enums, and status rules used by both apps
```

The **shared package** is the key design choice. The form validation and the API validation are the same Zod schema, and the "one step forward only" rule is one function (`canTransition`) used by both the API and the staff button. They cannot drift apart.

| Area     | Choices                                                                                                                                                                            |
| -------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Frontend | React Router, TanStack Query (server data, loading and error states), Zustand (session only), React Hook Form + Zod, Tailwind CSS v4, sonner (notifications), lucide-react (icons) |
| Backend  | Express 5, Prisma 7 with the better-sqlite3 driver adapter, jsonwebtoken, bcryptjs, helmet, express-rate-limit, pino                                                               |
| Testing  | Vitest, Supertest, React Testing Library, Playwright                                                                                                                               |
| Tooling  | TypeScript 6 (strict), ESLint 9 with jsx-a11y, Prettier, GitHub Actions CI                                                                                                         |

### Frontend structure

```
apps/web/src/
  app/             App.tsx (routes only) and guards.tsx (RequireAuth, RequireHomeowner, GuestOnly)
  components/
    layout/        AppLayout, AppHeader, AuthLayout, BrandLogo, SkipLink
    form/          TextField (label, hint, and error wiring)
    ui/            Button, Card, PageHeading, and loading/error/empty states
  features/
    auth/          sign-in and register pages, session store, useSignOut
    requests/      list, new, and detail pages, form, badges, filter, API hooks
  lib/             API client and date formatting
```

Shared building blocks live in `components/`. Anything specific to one feature lives inside that feature. Signed-in pages render inside `AppLayout` (skip link, header, and main region). The sign-in and register pages share `AuthLayout`.

### Data model

```
Household 1──* User          (staff have no household)
Household 1──* Request *──1 User (createdBy)
Request   1──* StatusEvent *──1 User (actor)
```

| Model       | Fields                                                                                                                                                          |
| ----------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Household   | id, name                                                                                                                                                        |
| User        | id, email (unique), passwordHash, name, role (`HOMEOWNER`, `STAFF`), householdId                                                                                |
| Request     | id, householdId, createdById, title, description, priority (`LOW`, `MEDIUM`, `HIGH`, `URGENT`), status (`NEW`, `IN_PROGRESS`, `COMPLETE`), createdAt, updatedAt |
| StatusEvent | id, requestId, fromStatus (empty on creation), toStatus, actorId, createdAt                                                                                     |

`StatusEvent` is the audit trail: one row when a request is created, and one per status change. IDs are UUIDs, so they can't be guessed by counting.

### API

All responses are JSON. Errors always look like `{ "error": { "code", "message", "details?" } }`.

| Method | Path                       | Who       | Success                                           | Errors                  |
| ------ | -------------------------- | --------- | ------------------------------------------------- | ----------------------- |
| POST   | `/api/auth/register`       | Anyone    | 201 `{ user }` (no token: the user then signs in) | 400, 409, 429           |
| POST   | `/api/auth/login`          | Anyone    | `{ token, user }`                                 | 400, 401, 429           |
| GET    | `/api/auth/me`             | Signed in | `{ user }`                                        | 401                     |
| GET    | `/api/requests?status=NEW` | Signed in | `{ requests }` (homeowners: own household only)   | 400, 401                |
| POST   | `/api/requests`            | Homeowner | 201 `{ request }`                                 | 400, 401, 403, 413      |
| GET    | `/api/requests/:id`        | Signed in | `{ request }` with history                        | 401, 404                |
| PATCH  | `/api/requests/:id/status` | Staff     | `{ request }` with history                        | 400, 401, 403, 404, 409 |
| GET    | `/api/health`              | Anyone    | `{ status: "ok" }`                                |                         |

`PATCH` takes `{ "status": "IN_PROGRESS" }`. The client names the target status rather than saying "advance", so a double click cannot skip a step: the second click gets a 409.

### Authentication and authorization

- **Sign-in:** demo users are seeded with bcrypt-hashed passwords. Login returns a signed JWT (HS256, 8 hours) that holds only the user's id.
- **Registration:** anyone can create an account. The server always makes it a `HOMEOWNER` and always creates a **new household** from the entered address, in one transaction. Role or household values sent by the client are ignored, and typing an existing address creates a separate household, so a new account can never see someone else's requests. Passwords must be 8 to 72 characters and are stored as bcrypt hashes. A duplicate email returns 409 "An account with this email already exists." After registering, the user goes to the sign-in page with their email filled in; they are not signed in automatically.
- **Every request** verifies the token and then **loads the user from the database**, so role and household always come from the current record. Changing a user's role takes effect immediately, and a forged role claim does nothing.
- **Rules are enforced in the API.** The UI hides buttons for convenience, but the API is the security boundary:
  - Homeowners are scoped to their household in one place (`visibleTo()` in `requests.service.ts`) used by both list and detail.
  - Another household's request returns **404, the same as a missing one**, so request IDs cannot be probed.
  - Only staff can change status (`requireRole('STAFF')`), and the service refuses creation by anyone without a household.
- **Status changes** run in a database transaction: read the current status, check `canTransition`, update with a condition on the old status, and write the audit row. Two simultaneous updates cannot both succeed.
- **Session in the browser:** the token is kept in `sessionStorage` (it survives a reload and ends when the tab closes). On any 401, the app signs out.
- **Other protections:** login rate limit (20 attempts per 15 minutes), helmet headers, a 20 KB body limit, tokens redacted from logs, a generic message for a wrong email or password, and similar timing whether or not the email exists.

### Key design tradeoffs

| Decision                                 | Why                                           | Cost                                                                                                                        |
| ---------------------------------------- | --------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| Bearer token in `sessionStorage`         | Simple, easy to test, no CSRF handling needed | Readable by scripts if the page ever had an XSS bug. Production should use an httpOnly cookie.                              |
| No refresh tokens or server-side logout  | Keeps auth small for a demo                   | A stolen token works until it expires (8 hours). Deleting a user or changing their role does take effect immediately.       |
| 404 instead of 403 for other households  | Doesn't reveal that a request exists          | Slightly less specific error for the user                                                                                   |
| Monorepo with a shared package           | One set of rules for UI and API               | A little more setup than two separate apps                                                                                  |
| SQLite                                   | Zero setup for reviewers                      | Single writer, so not suited to many concurrent staff at scale. The Prisma schema moves to Postgres with a provider change. |
| Prisma (developer's choice) over Drizzle | Familiar, mature migrations                   | Tests use a SQLite file rebuilt from migrations, reseeded before each test, and run one file at a time                      |
| Filter in the URL, not in state          | Shareable links, the back button works        | None meaningful                                                                                                             |

### Accessibility

Every field has a visible label. Errors are linked with `aria-describedby` and announced with `role="alert"`. Invalid fields set `aria-invalid`. Focus moves to the page heading on navigation. There's a skip link, visible focus outlines, 44px touch targets, status shown as text (not color alone), reduced-motion support, and a live region that announces result counts when filtering. The end-to-end test signs in using only the keyboard and checks for no horizontal scrolling at phone width.

## Known issues and limitations

- **Not production auth:** no password reset or token revocation (see tradeoffs).
- **No email verification:** anyone can register with any email address, including one they don't own. This must be added before real use.
- **Registration reveals whether an email has an account** (the "already exists" message). This is a deliberate usability choice. With email verification in place, the response could be the same either way.
- **One person per household:** each registration creates its own household. Family members can't share one yet (that needs an invitation flow).
- **Rate limit behind a proxy:** the login limit keys on IP and `trust proxy` isn't set. Behind a load balancer, all users could share one limit.
- **No pagination:** the list loads every request the user can see. Fine for a demo, not for thousands of requests.
- **The "conflict" branch of a status update isn't directly tested.** SQLite runs transactions one after another, so the simultaneous-update test is caught by the transition rule (409 `INVALID_TRANSITION`) before reaching the conditional update (409 `CONFLICT`). The branch matters on databases with real concurrency.
- **End-to-end tests need Google Chrome** and aren't run in CI. CI runs typecheck, lint, and the 79 unit, component, and API tests.
- **Times show in the viewer's time zone**, formatted in US English.

## Time spent

See [docs/TIME_LOG.md](docs/TIME_LOG.md) for the breakdown.

| Activity                                                                      | Time                                                           |
| ----------------------------------------------------------------------------- | -------------------------------------------------------------- |
| Reading the brief and planning (with the developer)                           | 66 min                                                         |
| Build, tests, review, fixes, and docs (agent, wall clock, 13:00 to 13:26 IST) | 26 min                                                         |
| Self-registration, added after delivery (agent, 13:43 to 13:50 IST)           | 7 min                                                          |
| Frontend layout refactor (agent, 14:46 to 14:49 IST)                          | 3 min                                                          |
| Developer review, emails, and Loom                                            | See the developer rows in [docs/TIME_LOG.md](docs/TIME_LOG.md) |

## Next three priorities

1. **Production-grade sign-in:** email verification for new accounts, password reset, and a real identity provider or httpOnly session cookies with refresh and revocation.
2. **Notify homeowners of status changes:** email first, then SMS once provider costs and consent are agreed (see the scope-change response in [docs/midpoint-update.md](docs/midpoint-update.md)).
3. **Staff productivity:** pagination, search, sort by priority, staff notes on a status change, and a hosted staging environment with Postgres for stakeholder review.

## Project documents

- [AI_WORKLOG.md](AI_WORKLOG.md): how AI agents were used and how their work was checked
- [docs/PLAN.md](docs/PLAN.md): original plan
- [docs/kickoff-email.md](docs/kickoff-email.md), [docs/midpoint-update.md](docs/midpoint-update.md), and [docs/delivery-note.md](docs/delivery-note.md): stakeholder communications
- [CLAUDE.md](CLAUDE.md): rules given to the coding agent

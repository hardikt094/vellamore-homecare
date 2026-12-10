# Project Plan

Vellamore homeowner request app. Fictional assessment with synthetic data. Effort cap: 6 hours.

## Goal

Homeowners submit home-help requests and track progress. Staff review all requests and advance their status (New → In progress → Complete). Every status change records the actor and timestamp. Access rules are enforced in the API.

## Architecture

Turborepo monorepo with pnpm workspaces.

| Package           | Purpose                                                   |
| ----------------- | --------------------------------------------------------- |
| `apps/web`        | React + TypeScript frontend (Vite)                        |
| `apps/api`        | Express 5 API with Prisma and SQLite                      |
| `packages/shared` | Zod schemas, enums, status transition rules, shared types |

The shared package means the frontend and backend use the same validation and the same status rules.

## Stack

**Frontend:** React 19, TypeScript, Vite, React Router, TanStack Query (server state), Zustand (auth session only), React Hook Form, Zod, Tailwind CSS v4, clsx, lucide-react, sonner. Tests: Vitest, React Testing Library, user-event, jest-dom.

**Backend:** Node.js 22, Express 5, Prisma 7 with the better-sqlite3 driver adapter, SQLite, jsonwebtoken, bcryptjs, helmet, cors, express-rate-limit, pino. Tests: Vitest and Supertest.

**Tooling:** TypeScript 6 (strict), ESLint 9, Prettier, Turborepo, GitHub Actions CI.

Version notes: TypeScript is pinned to 6.0 because typescript-eslint does not support 7.x yet. ESLint is pinned to 9 because eslint-plugin-jsx-a11y does not support 10 yet. Prisma is pinned to the stable 7.10.1 because the npm `latest` tag points to an 8.0 release candidate.

## Data model

- **Household**: id, name
- **User**: id, email, passwordHash, name, role (`HOMEOWNER` | `STAFF`), householdId (null for staff)
- **Request**: id, householdId, createdById, title, description, priority (`LOW` | `MEDIUM` | `HIGH` | `URGENT`), status (`NEW` | `IN_PROGRESS` | `COMPLETE`), createdAt, updatedAt
- **StatusEvent**: id, requestId, fromStatus (null on creation), toStatus, actorId, createdAt

Seed: two households, one homeowner each, one staff user, and a few sample requests.

## API

| Method | Path                       | Who       | Notes                                             |
| ------ | -------------------------- | --------- | ------------------------------------------------- |
| POST   | `/api/auth/login`          | Public    | Returns `{ token, user }`                         |
| GET    | `/api/auth/me`             | Signed in | Current user                                      |
| GET    | `/api/requests?status=`    | Signed in | Homeowners see their household only               |
| POST   | `/api/requests`            | Homeowner | Staff receive 403                                 |
| GET    | `/api/requests/:id`        | Signed in | Includes history. Other households receive 404.   |
| PATCH  | `/api/requests/:id/status` | Staff     | Body `{ status }`. Next step only, otherwise 409. |
| GET    | `/api/health`              | Public    | Health check                                      |

Error shape: `{ error: { code, message, details? } }`.

Status changes run in a transaction with a conditional update on the expected current status, so two concurrent updates cannot both succeed.

## Authentication

Seeded users with bcrypt-hashed passwords. Login returns a JWT (8-hour expiry). The frontend sends it as a bearer token and keeps it in sessionStorage. Production would use httpOnly cookies, refresh tokens, and a real identity provider.

## Tests

| Requirement            | Test                                                                          |
| ---------------------- | ----------------------------------------------------------------------------- |
| Complete workflow      | Homeowner creates, staff advances twice, history has three events with actors |
| Invalid input          | Missing, too long, or invalid fields return 400                               |
| Invalid transitions    | Skips, backwards moves, and changes after Complete return 409                 |
| Cross-household access | Another homeowner gets 404 and never sees the request in their list           |
| Staff-only updates     | Homeowner gets 403, no token gets 401                                         |

## Milestones

| #   | Milestone                                      | Budget |
| --- | ---------------------------------------------- | ------ |
| M0  | Plan, kickoff, repo foundation                 | 20m    |
| M1  | Monorepo scaffold and tooling                  | 30m    |
| M2  | Shared package, Prisma schema, migration, seed | 35m    |
| M3  | Auth and requests API                          | 50m    |
| M4  | API tests                                      | 35m    |
|     | Midpoint update and scope-change response      | 10m    |
| M5  | Frontend pages                                 | 75m    |
| M6  | Frontend tests, accessibility, polish          | 25m    |
| M7  | README, AI worklog, delivery note              | 30m    |
| M8  | Loom recording                                 | 30m    |

## Commit policy

Commit after each completed step once typecheck, lint, and tests pass. Conventional Commits. No pushing until the developer decides.

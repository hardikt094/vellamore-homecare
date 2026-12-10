# Agent Instructions

Rules for AI coding agents working in this repository. See `docs/PLAN.md` for the full plan.

## Stack and pinned versions

- pnpm workspaces + Turborepo. Node.js 22 (>= 22.22).
- TypeScript 6.0 (not 7.x: typescript-eslint does not support it). Strict mode.
- ESLint 9 (not 10: eslint-plugin-jsx-a11y does not support it).
- Frontend: React 19, Vite, React Router, TanStack Query, Zustand (auth only), React Hook Form, Zod 4, **Tailwind CSS v4** (use `@tailwindcss/vite` and `@import "tailwindcss"`; no `tailwind.config.js`).
- Backend: **Express 5**, **Prisma 7** with `@prisma/adapter-better-sqlite3`, SQLite, jsonwebtoken, bcryptjs.
- Tests: Vitest, Supertest, React Testing Library.

## Commands

```bash
pnpm install          # install all workspaces
pnpm db:setup         # apply migrations and seed the database
pnpm dev              # run API and web together
pnpm typecheck        # type check all packages
pnpm lint             # lint all packages
pnpm test             # run all tests
```

## Rules

1. Validation schemas, enums, and status rules live in `packages/shared`. Never duplicate them in an app.
2. Authorization is enforced in the API. The UI may hide controls, but it is never the security boundary.
3. A homeowner reading another household's request gets 404, not 403, so request IDs do not leak.
4. Status changes must run in a transaction and write a `StatusEvent` row.
5. Every form field needs a visible `<label>`. Errors use `aria-describedby` and `role="alert"`. Everything must be keyboard reachable.
6. Before saying a task is done, run `pnpm typecheck`, `pnpm lint`, and `pnpm test`, and report the real output.
7. Never commit `.env`, `*.db` files, secrets, or the client brief (`*.docx`). Use synthetic data only.
8. Do not commit or push. The developer commits manually. Suggest a Conventional Commit message instead.

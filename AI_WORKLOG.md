# AI Work Log

How AI coding agents were used on this project, what they did, and how their work was checked.

Legend for each entry:
- **Agent:** work the AI agent did
- **Human:** decisions and review by the developer
- **Checks:** commands actually run and their real results

## Tools and models

| Tool | Model | Used for |
|---|---|---|
| Claude Code (VS Code extension) | Claude Opus 5.5 | Planning, implementation, running checks, commits, review |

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

### Human review (backend)

*To be filled in by the developer: what you reviewed in the diffs, anything you questioned or changed, and the commands you ran yourself.*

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

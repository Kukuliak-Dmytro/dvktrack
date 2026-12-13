# dvkTrack (Nutrition Tracker) — Architecture, Cloudflare Workers & Deployment Guidelines

This project is a TypeScript monorepo running on **Cloudflare Workers** as two decoupled edge applications:
- **Web (`apps/web`)**: `vinext` (Vite + React 19 RSC/SSR + `next-intl` + Tailwind v4) — deployed as `dvktrack-web`.
- **API (`apps/api`)**: `Hono` + Prisma WASM (`@prisma/adapter-d1`) + Cloudflare D1 + Cloudflare R2 + Vercel AI SDK (Gemini) — deployed as `dvktrack-api`.
- **Shared (`packages/shared`)**: Zero-runtime Zod validation schemas & pure nutrition calculations (`@dvktrack/shared`).

Detailed architecture & deployment documentation:
- [`.agent/rules/deployment-and-server.md`](.agent/rules/deployment-and-server.md)
- [`.agent/rules/project-structure.md`](.agent/rules/project-structure.md)
- [`.agent/rules/design-system.md`](.agent/rules/design-system.md)

---

## Production, Infrastructure & Deployment Context

- **Production URL**: `https://track.dvkpowered.org` (Cloudflare Workers Custom Domain on `dvktrack-web`).
- **GitHub Repository**: [https://github.com/Kukuliak-Dmytro/dvktrack](https://github.com/Kukuliak-Dmytro/dvktrack) (`git@github.com:Kukuliak-Dmytro/dvktrack.git`)
- **Worker-to-Worker Communication**:
  - `dvktrack-web` forwards all `/api/*` requests to `dvktrack-api` via Cloudflare **Service Binding** (`env.API.fetch(request)`) — zero network hop, zero CORS, same-origin `HttpOnly` cookies.
  - End-to-end type safety via **Hono RPC** (`hc<AppType>` importing `type { AppType } from "@dvktrack/api/rpc"`).
  - `dvktrack-web` holds **zero secrets** and zero DB/R2 bindings.
- **Cloudflare Data & Storage**:
  - **Database**: Cloudflare D1 (`dvktrack-db`, ID `67dc44d4-ca96-442a-a1ed-1bd0b8ed710e`). Migrations live in `apps/api/migrations/`.
  - **Object Storage**: Cloudflare R2 (`dvktrack-bucket`, binding `BUCKET`). Images stored under `images/<userId>/<chatId>/<timestamp>-<uuid>.<ext>` and served via zero-copy streaming (`GET /api/storage/file`).
- **Secrets Management (Infisical)**:
  - Required API secrets (`AUTH_SECRET`, `GEMINI_API_KEY`) are declared in `apps/api/wrangler.jsonc` (`secrets.required`).
  - **Local dev**: Zero-disk secrets injected into RAM via `infisical run --env=dev --path=/api -- ...` (no `.dev.vars` on disk).
  - **Production**: Managed in Infisical (`prod` `/api`) and pushed automatically to `dvktrack-api` via **Infisical Secret Sync**.
- **Git & Branching Strategy**:
  - `main`: Production Cloudflare Workers monorepo. Pushing to `main` triggers `.github/workflows/deploy-cf.yml`.
  - `legacy-main`: Archived Next.js 15 + Docker/PostgreSQL monolith (containers stopped on Mini PC as cold backup).
  - Always verify with `yarn typecheck` before pushing to `main`.
- **CI/CD Pipeline (`.github/workflows/deploy-cf.yml`)**:
  - Runs on `[self-hosted, minipc-nutrition]` (Mini PC runner with NVM): `yarn install --frozen-lockfile` → `yarn --cwd apps/api db:generate` → `yarn typecheck` → `yarn --cwd apps/api db:migrate:remote` → `yarn --cwd apps/api deploy` → `yarn --cwd apps/web deploy`.
- **Key Operations Commands**:
  - Local full-stack dev (both workers + Infisical): `yarn dev`
  - Local API only (port 4000): `yarn dev:api`
  - Typecheck all 3 workspaces: `yarn typecheck`
  - Apply D1 migrations locally / remote: `yarn db:migrate:local` / `yarn db:migrate:remote`
  - Live production logs: `npx wrangler tail dvktrack-api`
  - Instant rollback: `npx wrangler rollback` (from `apps/api` or `apps/web`)
  - Check Mini PC runner status: `ssh minipc "systemctl status actions.runner.*nutrition*"`

---

## Engineering Principles: Simplicity & Minimal Solutions

1. **Simplicity Over Overengineering (KISS & YAGNI)**:
   - Solve the immediate requirement directly without speculative abstractions or redundant wrapper layers.
   - Choose straightforward, readable code over clever type gymnastics or premature optimizations.
   - In Hono handlers and middlewares, name the Hono context parameter `context` (not `c` or `ctx`).

2. **No Legacy Compatibility (Unless Explicitly Requested)**:
   - Do not retain backward compatibility for obsolete, refactored, or superseded code unless the user explicitly asks for it.
   - Delete dead code, unused functions, obsolete fallbacks, and deprecated types completely.

3. **Minimal Working Solution (MWS)**:
   - Implement the smallest, cleanest blast-radius change that fully satisfies the task and passes verification.
   - Avoid introducing new dependencies or touching unrelated files.

4. **Reuse Base UI Components As-Is (Do Not Modify or Override Unless Requested)**:
   - Always reuse canonical components from `apps/web/src/components/ui/` (`Input`, `Textarea`, `Button`, `Dialog`, `DropdownMenu`, etc.) without changes.
   - Only modify a base component in `apps/web/src/components/ui/` when the user explicitly asks to change that component.
   - Do not pass ad-hoc `className` overrides for height, border-radius, padding, or typography on shared UI components unless there is an explicit, justified reason.

5. **Concise UI Copy — No Parenthetical Explanations**:
   - Keep interface labels, buttons, headings, and placeholders short and self-explanatory.
   - Do not add parentheses `(...)`, redundant units, `(optional)` tags, or verbose helper explanations to UI strings. Let clean hierarchy and context speak for themselves.

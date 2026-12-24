---
description: "Core architecture, commands, git/release guardrails, and engineering principles for dvkTrack."
---

# dvkTrack

TypeScript monorepo on **Cloudflare Workers** (`https://track.dvkpowered.org`):
- **`apps/web` (`@dvktrack/web`)**: `vinext` (Vite + React 19 RSC/SSR + `next-intl` + Tailwind v4) → `dvktrack-web`. Forwards `/api/*` to `dvktrack-api` via Service Binding (`env.API.fetch`) using Hono RPC (`hc<AppType>`). Holds zero secrets or DB/R2 bindings.
- **`apps/api` (`@dvktrack/api`)**: Hono + Prisma WASM (`@prisma/adapter-d1`) + Cloudflare D1 (`dvktrack-db`) + R2 (`dvktrack-bucket`) + Vercel AI SDK (Gemini) → `dvktrack-api`.
- **`packages/shared` (`@dvktrack/shared`)**: Isomorphic Zod schemas & pure nutrition calculations.

## Commands

- `yarn dev` — local full-stack dev (both workers, secrets injected into RAM via Infisical; never write `.dev.vars`)
- `yarn dev:api` — local API worker only (port 4000)
- `yarn lint` — lint all workspaces with Biome
- `yarn typecheck` — typecheck `shared`, `api`, and `web` (including Hono RPC contracts)
- `yarn test` — run unit test suite (Vitest)
- `yarn db:generate` — regenerate Prisma client from `apps/api/prisma/schema.prisma`
- `yarn db:migrate:local` — apply D1 SQL migrations locally (`apps/api/migrations/`)

## Git & Release Flow

- **`dev`**: Active integration branch. All commits and pushes go to `dev` (or feature branches targeting `dev`).
- **`main`**: Production branch. **Never commit directly on `main` or push directly to `main`** (enforced by `.agents/hooks.json`).
- **Releases**: Promote `dev` → `main` exclusively via PR using `/release`. PRs run `.github/workflows/ci.yml` (`Verify (lint, typecheck, test)`, required green before merge, no migrations); merging to `main` triggers `.github/workflows/deploy-cf.yml` (`db:generate` → `lint` → `typecheck` → `test` → `db:migrate:remote` → deploy API & Web on `ubuntu-latest`).
- **Pre-push**: `yarn lint`, `yarn typecheck`, and `yarn test` run automatically before `git push` via `.agents/hooks.json`.

## Engineering Principles

1. **KISS & YAGNI**: Implement the smallest, cleanest working solution (MWS). Avoid speculative abstractions, redundant wrappers, new dependencies, or unrelated edits.
2. **No Legacy Compatibility**: Unless explicitly requested, delete dead code, obsolete fallbacks, unused functions, and deprecated types completely.
3. **Zero Secrets on Disk**: Never write `.dev.vars` or hardcode secrets; rely on Infisical injection and Worker bindings.

## Workspace Customizations (`.agents/`)

- **Rules**:
  - [`.agents/rules/design-system.md`](.agents/rules/design-system.md) — UI tokens, radiuses, modals, inputs, base component integrity, i18n parity, and browser support (`apps/web/src`).
  - [`.agents/rules/api-worker.md`](.agents/rules/api-worker.md) — Hono RPC, `workerd`/D1/Prisma WASM, R2, and isomorphic `shared` invariants (`apps/api`, `packages/shared`).
- **Skills**:
  - [`.agents/skills/project-structure/SKILL.md`](.agents/skills/project-structure/SKILL.md) — monorepo topology, runtime boundaries, D1 schema, AI tools.
  - [`.agents/skills/db-migration/SKILL.md`](.agents/skills/db-migration/SKILL.md) — Prisma + Wrangler D1 SQL migration workflow.
  - [`.agents/skills/modern-web-guidance/SKILL.md`](.agents/skills/modern-web-guidance/SKILL.md) — Chrome Modern Web Guidance for HTML/CSS/client JS.
  - [`.agents/skills/release/SKILL.md`](.agents/skills/release/SKILL.md) — manual-only `/release` workflow (PR `dev` → `main`, merge, monitor deploy).
- **Subagents & MCP**:
  - [`.agents/agents/cloudflare.md`](.agents/agents/cloudflare.md) — Cloudflare ops/debugging specialist backed by [`.agents/mcp_config.json`](.agents/mcp_config.json) (`https://mcp.cloudflare.com/mcp`) and Wrangler CLI.
- **Hooks**: [`.agents/hooks.json`](.agents/hooks.json) — `PreToolUse` guards blocking direct pushes to `main` and running `lint`, `typecheck`, and `test` before `git push`.

# dvkTrack — Personal Nutrition & AI Meal Tracker

Live at **[https://track.dvkpowered.org](https://track.dvkpowered.org)**

A personal nutrition diary, recipe calculator, and multimodal AI food-logging assistant built as a **Cloudflare Workers monorepo** with zero single points of failure.

---

## Architecture

- **`apps/web` (`dvktrack-web`)**: Frontend & SSR built with **[vinext](https://github.com/cloudflare/vinext)** (Vite + React 19 RSC/SSR + Tailwind CSS v4 + `next-intl` `uk`/`en` + TanStack Query + Zustand). Forwards `/api/*` to the API Worker via a Cloudflare **Service Binding**.
- **`apps/api` (`dvktrack-api`)**: Edge REST & AI Streaming API built with **[Hono](https://hono.dev)**, **Prisma WASM** (`@prisma/adapter-d1`), **Cloudflare D1** (SQLite), **Cloudflare R2** (zero-copy image streaming), Web Crypto API auth, and **Vercel AI SDK** (Google Gemini).
- **`packages/shared` (`@dvktrack/shared`)**: Isomorphic Zod schemas and nutrition math shared between browser and edge workers.
- **Type-Safe RPC**: End-to-end TypeScript contracts via **Hono RPC** (`hc<AppType>`) with zero codegen.
- **Secrets**: Managed in **Infisical** (zero-disk local injection via `infisical run` + automatic Secret Sync to Cloudflare Workers in production).

---

## Prerequisites

- **Node.js** 22+ & **Yarn** 1.x
- **Infisical CLI** (`npm install -g @infisical/cli`, logged in via `infisical login`)
- **Cloudflare account** (for remote D1/R2 and deployments via `wrangler login`)

---

## Local Development

```bash
# 1. Install all workspace dependencies
yarn install

# 2. Generate D1 Prisma Client & apply local D1 migrations
yarn db:generate
yarn db:migrate:local

# 3. Start BOTH Workers (vinext Web + Hono API via Service Binding) with Infisical secrets
yarn dev
```

Open **[http://localhost:3000](http://localhost:3000)** — `/uk` and `/en` are served by `vinext`, and `/api/*` routes directly to the local Hono Worker (`dvktrack-api`) with local Miniflare D1 & R2.

> To run only the API Worker standalone on port `4000`:
> ```bash
> yarn dev:api
> ```

---

## Common Commands

```bash
# Typecheck all 3 workspaces (shared + api + web + Hono RPC contracts)
yarn typecheck

# Build web worker (vinext RSC + SSR + Client + Static Assets)
yarn build

# Apply D1 migrations locally / to remote Cloudflare D1
yarn db:migrate:local
yarn db:migrate:remote

# Manual deploy (API first, then Web)
yarn deploy:api
yarn deploy:web
```

---

## CI/CD & Branches

- **`main`**: Production Cloudflare Workers monorepo. Pushing to `main` runs `.github/workflows/deploy-cf.yml` (typecheck → remote D1 migrations → deploy `dvktrack-api` → deploy `dvktrack-web`).
- **`legacy-main`**: Archived Next.js 15 + Docker/PostgreSQL version.

# Deployment, Cloudflare Workers & CI/CD Guidelines for dvkTrack

This document defines the production architecture, Cloudflare resources, secrets workflow, and CI/CD pipeline for **dvkTrack** (`https://track.dvkpowered.org`).

---

## 1. Production Architecture

```text
Browser (https://track.dvkpowered.org)
   │
   ▼
[Cloudflare Static Assets]  (public/*, client JS/CSS chunks)
   │ (dynamic routes)
   ▼
[Worker 1: dvktrack-web]    (vinext + React 19 RSC/SSR + next-intl)
   │
   ├── /uk/*, /en/*  ──▶ vinext App Router
   └── /api/*        ──▶ Service Binding (env.API.fetch, 0ms, no CORS)
                            │
                            ▼
                     [Worker 2: dvktrack-api]  (Hono + Prisma WASM + AI SDK)
                            ├── env.DB     ──▶ Cloudflare D1 (dvktrack-db)
                            ├── env.BUCKET ──▶ Cloudflare R2 (dvktrack-bucket)
                            └── env.*      ──▶ Infisical Secret Sync (AUTH_SECRET, GEMINI_API_KEY)
```

---

## 2. Cloudflare Resources & Bindings

| Resource | Name / ID | Binding | Worker |
| :--- | :--- | :--- | :--- |
| **Web Worker** | `dvktrack-web` | — | `apps/web` |
| **API Worker** | `dvktrack-api` | `API` (Service Binding) | `apps/api` (called by `apps/web`) |
| **Custom Domain** | `track.dvkpowered.org` | `routes[].custom_domain: true` | `dvktrack-web` |
| **D1 Database** | `dvktrack-db` (`67dc44d4-ca96-442a-a1ed-1bd0b8ed710e`) | `DB` | `dvktrack-api` |
| **R2 Bucket** | `dvktrack-bucket` | `BUCKET` | `dvktrack-api` |

- **Custom Domain Priority**: `track.dvkpowered.org` is a Worker Custom Domain, which takes precedence over the wildcard `*.dvkpowered.org` Zero Trust Tunnel route. Traffic goes straight to Cloudflare Edge without touching the home Mini PC.
- **Deploy Order**: `dvktrack-api` must always exist before deploying `dvktrack-web` (because `dvktrack-web` references `"service": "dvktrack-api"`).

---

## 3. Secrets Management (Infisical)

`apps/api/wrangler.jsonc` declares a strict secret contract:
```jsonc
"secrets": {
  "required": ["AUTH_SECRET", "GEMINI_API_KEY"]
}
```

- **Local Development (Zero-Disk)**:
  - Secrets are never stored in `.dev.vars` on disk.
  - `yarn dev` (`apps/web`) and `yarn dev:api` (`apps/api`) wrap Vite/Wrangler with `infisical run --env=dev --path=/api -- ...`, injecting secrets into RAM only.
  - Non-secret model settings (`GEMINI_MODEL`, `GEMINI_TRANSCRIBE_MODEL`) live in `apps/api/wrangler.jsonc` under `"vars"`.
- **Production (Push Secret Sync)**:
  - Infisical project `dvktrack` (`prod` environment, `/api` path) syncs `AUTH_SECRET` and `GEMINI_API_KEY` automatically to Cloudflare Worker `dvktrack-api` via **Infisical Secret Sync**.
  - `dvktrack-web` has **zero secrets**.

---

## 4. Database Migrations (Cloudflare D1 + Prisma)

Prisma manages the schema (`apps/api/prisma/schema.prisma`, SQLite provider, isolated client output `apps/api/src/generated/prisma`), while Wrangler executes SQL migrations in `apps/api/migrations/`.

### Creating a new migration
```bash
# 1. Edit apps/api/prisma/schema.prisma
# 2. Generate SQL diff into apps/api/migrations/0002_<name>.sql
npx prisma migrate diff \
  --from-local-d1 \
  --to-schema-datamodel apps/api/prisma/schema.prisma \
  --script > apps/api/migrations/0002_<name>.sql

# 3. Apply and test locally
yarn db:migrate:local
yarn db:generate

# 4. Commit and push to main (CI automatically runs db:migrate:remote)
```

> **SQLite DateTime Note**: `@prisma/adapter-d1` stores `DateTime` as `YYYY-MM-DDTHH:mm:ss.sss+00:00`. Always query date columns by UTC day range (`gte..lt`) rather than exact string equality.

---

## 5. CI/CD Pipeline (`.github/workflows/deploy-cf.yml`)

Pushing to `main` (when `apps/**`, `packages/**`, `package.json`, `yarn.lock`, or the workflow changes) triggers `Deploy Cloudflare Workers` on the self-hosted Mini PC runner (`[self-hosted, minipc-nutrition]`):

1. Loads NVM (`~/.nvm/nvm.sh`)
2. `yarn install --frozen-lockfile`
3. `yarn --cwd apps/api db:generate`
4. `yarn typecheck` (checks `@dvktrack/shared`, `@dvktrack/api`, and `@dvktrack/web` including Hono RPC contracts)
5. `yarn --cwd apps/api db:migrate:remote`
6. `yarn --cwd apps/api deploy`
7. `yarn --cwd apps/web deploy` (`vite build && wrangler deploy`)

### Required GitHub Repository Secrets
- `CLOUDFLARE_API_TOKEN` — Custom token with:
  - Account policy: `Workers Scripts (Read, Edit)`, `D1 (Read, Edit)`, `Account Settings (Read)`
  - Zone policy (`dvkpowered.org`): `Workers Routes (Edit)`, `DNS (Edit)`, `Zone (Read)`
- `CLOUDFLARE_ACCOUNT_ID` — 32-character Cloudflare Account ID.

---

## 6. Operations, Observability & Rollback

```bash
# Stream live structured JSON logs from production API
npx wrangler tail dvktrack-api

# Stream live logs from Web Worker
npx wrangler tail dvktrack-web

# List deployed versions & rollback in ~1 second
cd apps/api && npx wrangler versions list && npx wrangler rollback

# Run ad-hoc SQL on remote D1
cd apps/api && npx wrangler d1 execute dvktrack-db --remote --command "SELECT count(*) FROM food_log_entries;"

# Check Mini PC GitHub Actions runner service
ssh minipc "systemctl status actions.runner.*nutrition*"

# Production healthcheck (tests web -> Service Binding -> api -> D1)
curl -s https://track.dvkpowered.org/api/health
```

---

## 7. Legacy Backup (`legacy-main`)

The previous Next.js 15 + Docker + PostgreSQL + MinIO setup is archived on the `legacy-main` Git branch. Its Docker containers on `minipc` (`nutrition_tracker_*`) are stopped (`docker compose stop`) with volumes preserved as a cold backup.

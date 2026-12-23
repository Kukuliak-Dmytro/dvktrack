---
name: db-migration
description: >-
  Creates, validates, and applies Cloudflare D1 SQL migrations from Prisma schema changes in apps/api. Use when adding or altering Prisma models, columns, indexes, or constraints in apps/api/prisma/schema.prisma. Don't use for runtime Prisma queries, API routes, or deploying to production (use /release).
---

# Cloudflare D1 & Prisma Migration Workflow

`apps/api` uses Prisma (`apps/api/prisma/schema.prisma`, SQLite provider, WASM client output at `apps/api/src/generated/prisma`) for schema & types, and Wrangler D1 SQL files in `apps/api/migrations/` for execution.

## Zero-Downtime Rule: Expand and Contract

CI runs `yarn --cwd apps/api db:migrate:remote` **before** deploying the new `dvktrack-api` Worker. Every migration **must work safely with both the currently deployed code and the new code**:

- **Expand first**: Add new tables, nullable columns, columns with defaults, or new indexes in a release that works with existing code.
- **Migrate code**: Deploy application code that reads/writes the new schema (backfilling if needed) while tolerating both old and new states.
- **Contract later**: Only drop or rename obsolete columns, tables, or tighten `NOT NULL`/unique constraints in a **subsequent** release after production code no longer reads or writes them.
- **Never** drop or rename a live column/table in the same release that removes references to it in `apps/api`.

## Steps

### 1. Edit Schema

Modify `apps/api/prisma/schema.prisma`. Keep SQLite/D1 constraints in mind:
- No native enums in SQLite (model statuses/types as `String` or validated Zod unions in `@dvktrack/shared`).
- `DateTime` columns store ISO-8601 UTC strings (`YYYY-MM-DDTHH:mm:ss.sss+00:00`).

### 2. Determine the Next Migration Number

List existing migrations in `apps/api/migrations/` and increment the 4-digit prefix (e.g., `0005_<snake_case_name>.sql`):
```bash
ls apps/api/migrations/
```

### 3. Generate the SQL Diff

Generate the SQL migration against the local D1 state:
```bash
npx prisma migrate diff \
  --from-local-d1 \
  --to-schema-datamodel apps/api/prisma/schema.prisma \
  --script > apps/api/migrations/<NNNN>_<name>.sql
```

> Inspect the generated `.sql` file carefully before applying. SQLite table rebuilds (`PRAGMA foreign_keys=OFF; CREATE TABLE new_...`) are normal for column drops/type changes—verify expand-and-contract compatibility and confirm no unintended data loss occurs.

### 4. Apply Locally, Regenerate Client & Verify

```bash
yarn db:migrate:local
yarn db:generate
yarn lint
yarn typecheck
yarn test
```

### 5. Production Application

- **Never** run `yarn db:migrate:remote` ad-hoc unless explicitly requested by the user.
- Production migrations run automatically in CI (`.github/workflows/deploy-cf.yml`) when `dev` is merged into `main` via `/release`.

---
trigger: glob
globs: "**/apps/api/src/**/*.ts, **/apps/api/prisma/**, **/packages/shared/src/**/*.ts"
description: "Cloudflare Workers (workerd), Hono RPC, Prisma/D1, R2, and isomorphic shared package invariants."
---

# dvkTrack — API Worker & Shared Package Rules

## 1. Hono & RPC Contract (`apps/api`)

- **Context parameter naming**: Always name the Hono context parameter `context` (never `c` or `ctx`).
- **Route chaining**: Chain all Hono route definitions (`.get(...).post(...).patch(...).delete(...)`) so `export type AppType = typeof routes` preserves full Hono RPC inference for `apps/web`.
- **Background work**: Call `context.executionCtx.waitUntil(...)` directly without destructuring `executionCtx`.
- **Validation**: Validate all request bodies and query parameters with Zod schemas from `@dvktrack/shared` via `@hono/zod-validator`.

## 2. Cloudflare Workers (`workerd`), D1 & Prisma WASM

- **Per-request PrismaClient**: Never create module-level I/O or database singletons. Always use the per-request `PrismaClient` instantiated by `dbMiddleware` via `@prisma/adapter-d1` (`src/generated/prisma/wasm`).
- **SQLite/D1 DateTime queries**: `@prisma/adapter-d1` stores `DateTime` as `YYYY-MM-DDTHH:mm:ss.sss+00:00`. Always filter date columns using UTC day ranges (`gte..lt`), never exact string equality.
- **No Node-only I/O assumptions**: Run inside `workerd` V8 isolates (`nodejs_compat` only where explicitly supported). Use Web Crypto API (`crypto.subtle`) for auth/hashing and Web Streams (`new Response(object.body, { headers })`) for zero-copy R2 streaming.
- **Secrets**: Never read `.dev.vars` or hardcode secrets. Access `AUTH_SECRET` and `GEMINI_API_KEY` exclusively from `context.env` (declared in `apps/api/wrangler.jsonc` `secrets.required`).
- **Structured logging**: Emit JSON logs via `console.log(JSON.stringify(...))` for Cloudflare Workers Observability.

## 3. Shared Package (`packages/shared`)

- **Strictly isomorphic**: `"lib": ["ES2022"]` only — never import `dom` APIs, Node built-ins (`node:*`), Prisma, Hono, or React.
- **JIT `.ts` exports**: Export pure TypeScript Zod schemas and calculation helpers from `src/schemas/` and `src/calculations/` cleanly without build-step artifacts.

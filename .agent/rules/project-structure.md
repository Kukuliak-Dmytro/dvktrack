# dvkTrack — Project Structure & Architectural Guidelines

This document details the monorepo topology, runtime boundaries, data layer, AI engine, and component organization for **dvkTrack**.

---

## 1. Monorepo Topology

```text
dvktrack/
├── .agent/rules/
│   ├── design-system.md           # Fresh Herb Green palette, radius hierarchy, tokens
│   ├── project-structure.md       # Architectural breakdown (this file)
│   └── deployment-and-server.md   # Cloudflare Workers, D1, R2, Infisical, CI/CD
├── .github/workflows/
│   └── deploy-cf.yml              # Verify + D1 migrate + deploy API & Web on Mini PC runner
├── packages/
│   └── shared/                    # @dvktrack/shared (Zero-runtime, pure TS + Zod)
│       └── src/
│           ├── schemas/           # Zod schemas: auth, ingredient, recipe, foodLog, goals, cookingHistory
│           └── calculations/      # Pure nutrition & portion math
├── apps/
│   ├── api/                       # @dvktrack/api — Hono Worker (dvktrack-api)
│   │   ├── prisma/schema.prisma   # SQLite/D1 schema (8 models, outputs to src/generated/prisma)
│   │   ├── migrations/            # Versioned D1 SQL migrations (0001_init.sql, ...)
│   │   ├── wrangler.jsonc         # D1, R2, vars, secrets.required, observability
│   │   └── src/
│   │       ├── index.ts           # Chained Hono app exporting `AppType` for Hono RPC
│   │       ├── types.ts           # Explicit `ApiBindings` + `AppVariables` + `AppEnv`
│   │       ├── lib/
│   │       │   ├── db.ts          # Per-request PrismaClient over @prisma/adapter-d1 (WASM)
│   │       │   ├── auth.ts        # Web Crypto API (PBKDF2-SHA256 100k + HMAC-SHA256)
│   │       │   └── ai/            # Gemini adapter, 10 agent tools, system prompt, JSON logger
│   │       ├── middleware/        # dbMiddleware, requireAuth, optionalAuth
│   │       └── routes/            # auth, goals, dashboard, ingredients, recipes, food-log, storage, ai
│   └── web/                       # @dvktrack/web — vinext Worker (dvktrack-web)
│       ├── worker/index.ts        # Edge Gateway: /api/* -> env.API.fetch(), else vinext
│       ├── vite.config.ts         # vinext + @cloudflare/vite-plugin (rsc/ssr + auxiliaryWorkers)
│       ├── wrangler.jsonc         # Custom Domain track.dvkpowered.org + Service Binding `API`
│       ├── i18n.ts                # next-intl request config
│       ├── public/                # Static assets served by Cloudflare Static Assets
│       └── src/
│           ├── middleware.ts      # Locale routing (uk default, en)
│           ├── i18n/ & messages/  # Locale config and uk.json / en.json dictionaries
│           ├── lib/               # api-client.ts (Hono RPC hc<AppType>), queryClient.ts, utils.ts
│           ├── stores/            # Zustand stores (useChatStore.ts)
│           ├── components/        # ui, auth, dashboard, recipes, ingredients, ai, forms, layout, providers
│           └── app/               # vinext App Router: [locale]/(pages)/*, hooks/*, services/*
├── .infisical.yaml                # Infisical project link (no secrets)
└── package.json                   # Yarn Workspaces root
```

---

## 2. Runtime Boundaries & Package Rules

1. **`packages/shared` (`@dvktrack/shared`)**:
   - Strictly isomorphic (`"lib": ["ES2022"]` — no `dom`, no `@types/node`, no Prisma).
   - JIT internal package exporting `.ts` entrypoints directly (`.`, `./schemas`, `./calculations`).
2. **`apps/api` (`@dvktrack/api`)**:
   - Runs in Cloudflare `workerd` V8 Isolates.
   - **Per-request DB client**: `dbMiddleware` creates `new PrismaClient({ adapter: new PrismaD1(context.env.DB) })` via `src/generated/prisma/wasm` on each request — no module-level I/O singletons.
   - **Method chaining**: All Hono routes MUST be chained (`.get(...).post(...)`) so `export type AppType = typeof routes` preserves full RPC inference.
   - **Context naming**: Use `context` (not `c` or `ctx`) in Hono handlers and middlewares; call `context.executionCtx.waitUntil(...)` without destructuring.
   - **Auth**: Pure Web Crypto API (`PBKDF2-SHA256` at 100,000 iterations + constant-time `HMAC-SHA256` verification) + `HttpOnly` `SameSite=Lax` cookies via `hono/cookie`.
   - **R2 Storage**: Images uploaded to `images/<userId>/<chatId>/<timestamp>-<uuid>.<ext>` in `dvktrack-bucket` and served via zero-copy `new Response(object.body, { headers })`.
   - **Logging**: Structured JSON logs via `console.log(JSON.stringify(...))` for Cloudflare Workers Logs (`observability.enabled` + `traces.enabled`).
3. **`apps/web` (`@dvktrack/web`)**:
   - Runs on `vinext` + Vite Environment API (`rsc`, `ssr`, `client`).
   - Zero backend imports, zero DB/R2 bindings, zero secrets.
   - All API calls use **Hono RPC** (`api` in `src/lib/api-client.ts`, importing `type { AppType } from "@dvktrack/api/rpc"` — 0 bytes of server code in client bundle).

---

## 3. Core Database Schema (`apps/api/prisma/schema.prisma`)

SQLite/D1 schema with 8 models:
- **`User`**: `id`, `email`, `passwordHash` (`pbkdf2:<salt>:<hash>`), `name`.
- **`Ingredient`**: Nutritional values per 100g (`calories`, `protein`, `carbs`, `fat`, `fiber`), global (`userId: null`) or custom.
- **`Recipe` & `RecipeIngredient`**: Compound meals with servings, cooked weight, status (`RECENT` | `ARCHIVED`), favorite flag, and ingredient gram quantities.
- **`FoodLogEntry`**: Daily meal entries (`BREAKFAST`, `SNACK_1`, `LUNCH`, `SNACK_2`, `DINNER`) with macro snapshot and optional R2 `imageUrl`.
- **`DailyGoal`**: Target calories, maintenance baseline, goal type (`WEIGHT_LOSS`, `MUSCLE_GAIN`, `MAINTENANCE`), and macro targets.
- **`ChatSession` & `ChatMessage`**: Persistent AI chat history with serialized JSON `toolCalls` and `imageUrl`.

---

## 4. AI Engine (`apps/api/src/lib/ai/`)

- **Provider**: Google Gemini via `@ai-sdk/google` (`createGoogleGenerativeAI({ apiKey: env.GEMINI_API_KEY })`, default `gemini-2.5-flash`).
- **Streaming**: `POST /api/ai/chat` streams via `streamText(...).toUIMessageStreamResponse()` and persists assistant responses in the background via `context.executionCtx.waitUntil(...)`.
- **Voice Transcription**: `POST /api/ai/transcribe` transcribes Ukrainian/English food descriptions using Gemini multimodal input.
- **Agent Tools (`tools.ts`)**: 10 Zod-validated tools (`search_foods`, `get_available_dishes`, `create_ingredient`, `create_dish`, `log_food_entry`, `get_logged_meals`, `get_nutrition_goals`, `update_nutrition_goals`, `get_weight_loss_progress`, `get_nutrition_summary`, `delete_logged_meal`) receiving the per-request D1 `PrismaClient`.

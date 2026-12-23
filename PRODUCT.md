# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Built primarily for the creator's own daily nutrition tracking, with the craft, clarity, and polish expected of a public-facing product. Users track daily food intake, cook and log multi-ingredient home meals, monitor calorie deficit or surplus against maintenance targets, and review multi-day progress across desktop and mobile web.

## Product Purpose

dvkTrack (`track.dvkpowered.org`) is an AI-augmented nutrition and calorie tracking web application. It exists to make daily calorie and macronutrient tracking fast, accurate for home-cooked food, and clear enough to guide day-to-day energy balance decisions (weight loss, muscle gain, or maintenance). Success means logging meals with minimal friction, trusting the macro math of homemade dishes, and understanding progress at a glance.

## Positioning

- **AI-first logging**: A built-in Gemini nutrition assistant with 10 structured tools supports natural-language chat, Ukrainian/English voice transcription, and food photo uploads (stored in Cloudflare R2) to search foods, create ingredients or dishes, log meals, and inspect or adjust daily goals.
- **Accurate home-cooked recipe accounting**: Compound recipes/dishes track ingredient gram weights, servings, cooked weight, favorites, and `RECENT` vs. `ARCHIVED` lifecycle states so real home cooking translates cleanly into logged portions.

## Operating Context

- Daily meal logging across 5 structured meal slots (`BREAKFAST`, `SNACK_1`, `LUNCH`, `SNACK_2`, `DINNER`).
- Ongoing management of a personal + global ingredient catalog (per-100g calories, protein, carbs, fat, fiber) and reusable home-cooked recipes.
- Continuous goal tracking comparing daily intake against both target calories and maintenance baseline, visualized through a deficit/balance calendar and goal-percentage chart.
- Persistent AI chat sessions accessible alongside the main workspace (side panel on desktop, full screen on mobile).

## Capabilities and Constraints

- **Monorepo architecture**: Decoupled Cloudflare Workers setup (`apps/web` on `vinext` / React 19 RSC, `apps/api` on Hono + Prisma WASM over D1 + R2, `packages/shared` for Zod schemas and pure nutrition calculations).
- **Bilingual i18n**: Ukrainian (`uk`) is the primary interface language; English (`en`) is a full second-class locale via `next-intl`. All new UI copy and labels must support both locales.
- **Authentication & isolation**: Cookie-based auth (`HttpOnly`, `SameSite=Lax`); unauthenticated visitors see the sign-in flow on the root route, while authenticated users access their private diary, recipes, goals, and AI chat history.
- **Themes**: Supports both light and dark modes (`next-themes`).

## Brand Commitments

- **Name**: `dvkTrack`
- **Ecosystem**: Part of the **DVK Powered** ecosystem; shares core brand identity and vector assets (`DvkLogo`, `DvkIcon` in `apps/web/src/components/ui/dvk-logo.tsx`).
- **Voice**: Clear, practical, data-honest, and encouraging without marketing fluff.

## Evidence on Hand

- Live application codebase in `apps/web`, `apps/api`, and `packages/shared`.
- Bilingual dictionaries in `apps/web/src/messages/uk.json` and `apps/web/src/messages/en.json`.
- Brand logo components in `apps/web/src/components/ui/dvk-logo.tsx` and favicons in `apps/web/public/`.
- Existing design guidelines in `.agents/rules/design-system.md`.
- **Absences**: No public testimonials, third-party reviews, user count benchmarks, or pricing tiers exist; future work must not fabricate them.

## Product Principles

1. **Speed over ceremony**: Logging a meal via AI (text, voice, photo) or quick selection should take seconds, never feel like data entry.
2. **Real-kitchen accuracy**: Home-cooked recipes, cooked weights, and portion math are first-class workflows, not afterthoughts.
3. **Personal rigor, public clarity**: Optimize for real daily personal use while keeping every screen self-explanatory and polished enough for any new user.
4. **Ukrainian-first, bilingual by default**: Design and copy must read naturally in Ukrainian and English without awkward truncation or untranslated gaps.
5. **Honest numbers**: Deficit, maintenance, macro splits, and progress metrics must stay clear, scannable, and grounded in actual logged data.

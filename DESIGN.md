---
name: dvkTrack
description: Calm, tactile AI-augmented nutrition tracker with warm earth-toned surfaces and fresh herb green accents.
colors:
  fresh-herb: "hsl(85, 49%, 48%)"
  fresh-herb-active: "hsl(85, 52%, 40%)"
  fresh-herb-tint: "hsl(85, 45%, 94%)"
  fresh-herb-tint-active: "hsl(85, 45%, 88%)"
  cyber-lime-dark: "hsl(83, 78%, 55%)"
  warm-parchment: "hsl(38, 22%, 96%)"
  warm-parchment-active: "hsl(38, 22%, 92%)"
  warm-stone: "hsl(38, 18%, 91%)"
  warm-stone-active: "hsl(38, 18%, 86%)"
  stone-border: "hsl(38, 15%, 84%)"
  stone-border-active: "hsl(38, 15%, 72%)"
  espresso-ink: "hsl(35, 15%, 12%)"
  umber-ink: "hsl(35, 15%, 38%)"
  clay-ink: "hsl(35, 15%, 62%)"
  obsidian-bg: "hsl(38, 22%, 4%)"
  obsidian-surface: "hsl(38, 18%, 9%)"
  obsidian-border: "hsl(38, 15%, 16%)"
  terracotta-destructive: "hsl(4, 78%, 54%)"
  amber-warning: "hsl(42, 95%, 48%)"
  meadow-success: "hsl(145, 65%, 40%)"
typography:
  display:
    fontFamily: "Poppins, Inter, sans-serif"
    fontSize: "1.875rem"
    fontWeight: 700
    lineHeight: 1.2
  headline:
    fontFamily: "Poppins, Inter, sans-serif"
    fontSize: "1.5rem"
    fontWeight: 500
    lineHeight: 1.5
  title:
    fontFamily: "Poppins, Inter, sans-serif"
    fontSize: "1.125rem"
    fontWeight: 500
    lineHeight: 1.5
  body:
    fontFamily: "Inter, -apple-system, BlinkMacSystemFont, \"Segoe UI\", sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.5
  label:
    fontFamily: "Inter, -apple-system, BlinkMacSystemFont, \"Segoe UI\", sans-serif"
    fontSize: "0.75rem"
    fontWeight: 600
    lineHeight: 1.4
    letterSpacing: "0.05em"
rounded:
  sm: "10px"
  md: "12px"
  default: "14px"
  lg: "16px"
spacing:
  1: "4px"
  2: "8px"
  4: "16px"
  6: "24px"
  12: "48px"
  16: "64px"
components:
  button-primary:
    backgroundColor: "{colors.fresh-herb}"
    textColor: "{colors.warm-parchment}"
    rounded: "{rounded.default}"
    height: "40px"
    padding: "0 16px"
  button-primary-hover:
    backgroundColor: "{colors.fresh-herb-active}"
    textColor: "{colors.warm-parchment}"
  button-secondary:
    backgroundColor: "{colors.warm-stone}"
    textColor: "{colors.espresso-ink}"
    rounded: "{rounded.md}"
    height: "36px"
    padding: "0 12px"
  button-outline:
    backgroundColor: "{colors.warm-parchment}"
    textColor: "{colors.espresso-ink}"
    rounded: "{rounded.md}"
    height: "36px"
    padding: "0 12px"
  button-destructive:
    backgroundColor: "{colors.terracotta-destructive}"
    textColor: "{colors.warm-parchment}"
    rounded: "{rounded.md}"
    height: "36px"
    padding: "0 12px"
  input-default:
    backgroundColor: "{colors.warm-parchment}"
    textColor: "{colors.espresso-ink}"
    rounded: "{rounded.md}"
    height: "36px"
    padding: "4px 12px"
  card-default:
    backgroundColor: "{colors.warm-parchment}"
    textColor: "{colors.espresso-ink}"
    rounded: "{rounded.lg}"
    padding: "16px 24px"
  nav-pill-active:
    backgroundColor: "{colors.warm-parchment}"
    textColor: "{colors.fresh-herb}"
    rounded: "{rounded.md}"
    padding: "6px 14px"
---

# Design System: dvkTrack

## Overview

**Creative North Star: "The Calm Pantry"**

dvkTrack is designed to feel like a calm, uncluttered home kitchen space—grounded in warm parchment and stone surfaces, quiet typography, and a single natural green accent. Rather than mimicking aggressive fitness apps with neon gauges, sterile clinical white, or gamified noise, the interface treats daily nutrition tracking as an everyday ritual of clarity and balance.

Information is structured for rapid scanning: key numbers (calorie deficit, daily intake, macro breakdowns) sit on soft, tactile surfaces separated by gentle tonal contrast and subtle borders. Elevation is reserved for layers that truly float above the workspace—such as modals, date pickers, and the AI nutrition assistant—keeping the core diary and analytics grounded and restful.

**Key Characteristics:**
- Warm earth-toned light surfaces paired with mathematically inverted obsidian dark mode (`L_dark = 100 - L_light`).
- Fresh Herb Green primary accent in light mode, shifting to high-legibility Obsidian Cyber Lime in dark mode.
- Tonal layering first, with only two standardized shadows for subtle cards and floating overlays.
- Height-bound corner radii (`10px`, `12px`, `14px`, `16px`) that scale proportionally with element height.
- Zero "fitness-bro" visual clutter, zero sterile pure-white (`#ffffff`) backgrounds, and disciplined semantic color roles for nutrients and calorie balance.

## Colors

The palette pairs warm stone neutrals (hue 35–38°) with a single Fresh Herb Green brand accent and three muted semantic status families, inverting mathematically for dark mode.

### Primary
- **Fresh Herb** (`--accent-base`): Primary CTAs, active navigation state, calorie metrics, deficit status indicators, and the `DvkLogo` / `DvkIcon` brand mark. Shifts to **Obsidian Cyber Lime** in dark mode for crisp legibility against near-black surfaces.
- **Fresh Herb Active** (`--accent-active`): Hover and pressed states for primary interactive controls.
- **Fresh Herb Tint / Tint Active** (`--accent-container`, `--accent-container-active`): Soft tinted containers for active AI assistant states, selected pills, and gentle positive callouts.

### Neutral
- **Warm Parchment** (`--bg-light`, `--bg-light-active`): Primary page canvas and default card background; shifts to **Obsidian Base** in dark mode.
- **Warm Stone** (`--bg-dark`, `--bg-dark-active`): Secondary/muted containers, navigation pill tracks, scrollbar tracks, and icon badges; shifts to **Obsidian Surface** in dark mode.
- **Stone Border / Border Active** (`--border`, `--border-active`): Hairline card dividers, input strokes, and hover/focus border elevation; also serves as the dietary fiber nutrient token.
- **Espresso Ink** (`--ink-primary`): Headings, primary body copy, key numeric KPIs, and the **Protein** nutrient token.
- **Umber Ink** (`--ink-secondary`): Subtitles, metadata, uppercase KPI labels, and the **Carbohydrates** nutrient token.
- **Clay Ink** (`--ink-tertiary`): Placeholders, disabled text, secondary hints, and the **Fat** nutrient token.

### Semantic Status & Nutrition Roles
- **Terracotta Destructive** (`--destructive-base`): Destructive actions (delete meal/recipe), logout hover states, and **Surplus** calorie status (`--color-status-surplus`).
- **Amber Warning** (`--warning-base`): Cautionary notices and **Maintenance** calorie balance (`--color-status-maintenance`).
- **Meadow Success** (`--success-base`): Confirmation toasts and completed states.
- **Nutrition Mapping**: Calories use `--accent-base`; Protein, Carbs, Fat, and Fiber step smoothly down the neutral ink/border scale (`--ink-primary` → `--ink-secondary` → `--ink-tertiary` → `--border-active`) so charts stay calm and legible without rainbow noise.

### Named Rules
- **The Mathematical Inversion Rule.** Dark mode neutrals preserve hue and saturation while inverting lightness (`L_dark = 100 - L_light`). Never introduce cool gray or pure `#000`/`#fff` overrides in dark mode.
- **The Token-Only Rule.** Every color must reference a semantic CSS custom property (`bg-background`, `text-foreground`, `bg-card`, `text-status-deficit`). Hardcoded hex values and generic Tailwind grays (`bg-zinc-*`, `text-gray-*`) are forbidden.

## Typography

**Display & Heading Font:** Poppins (fallback: Inter, sans-serif)
**Body & UI Font:** Inter (fallback: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif)

**Character:** Geometric warmth for headings paired with highly legible, neutral UI sans-serif for dense daily numbers, ingredient tables, and bilingual Ukrainian/English copy. *(Note: `Poppins` is currently loaded with the `latin` subset only, so Cyrillic headings fall back to `Inter`; future typography work should ensure cohesive Cyrillic display parity.)*

### Hierarchy
- **Display** (700 Bold, `1.5rem–1.875rem`, tight tracking): Hero KPI figures in stat cards (cumulative deficit, daily calories, logged days).
- **Headline** (500 Medium, `1.5rem` / `24px`, line-height `1.5`): Top-level page titles (`h1`).
- **Title** (500 Medium–600 Semibold, `1.125rem–1.25rem` / `18px–20px`, line-height `1.5`): Section headers (`h2`, `h3`), card titles, and modal titles.
- **Body** (400 Regular–500 Medium, `0.875rem–1rem` / `14px–16px`, line-height `1.5`): Food diary rows, recipe descriptions, AI chat messages, and form controls.
- **Label** (600 Semibold, `0.75rem` / `12px`, uppercase, tracking `0.05em`): KPI card headers, table column labels, and compact navigation pills.

### Named Rules
- **The Calm Numbers Rule.** Numeric metrics (calories, grams, deficit totals) lead with bold size and tabular/tight tracking while units (`ккал`, `г`, `kcal`) step down to muted secondary ink.

## Layout

dvkTrack uses a full-viewport (`h-screen overflow-hidden flex flex-col`) application shell so navigation, main content, and the AI assistant operate smoothly without nested page-scroll conflicts.

- **Top Header**: Fixed `64px` (`h-16`) full-width bar with a `max-w-7xl` inner container, translucent parchment backdrop (`bg-background/90 backdrop-blur-md`), and hairline bottom border. Houses brand lockup on the left, segmented pill navigation in the center on desktop (`md+`), and quick goals, locale/theme switchers, AI toggle, and auth controls on the right.
- **Split Workspace (`AppShell`)**: Below the header, `<main>` owns an independent vertical scroll container constrained to `max-w-4xl` (`px-3 sm:px-6 py-6 pb-24`), while `AIChatSidebar` docks on the right on desktop and expands to full-screen on mobile.
- **Dashboard Grid & Rhythm**: KPI summary cards use a 1 → 2 → 4 column responsive grid (`gap-3.5`); major dashboard sections stack vertically with `32px` (`gap-8`) rhythm, and inner analytics panels separate by `24px` (`gap-6`).
- **Spacing Scale**: Anchored to `--space-1` (`4px`), `--space-2` (`8px`), `--space-4` (`16px`), `--space-6` (`24px`), `--space-12` (`48px`), and `--space-16` (`64px`).

## Elevation & Depth

dvkTrack relies primarily on **tonal layering and hairline borders** (`--bg-light` vs. `--bg-dark`, `border-border/80`) to organize content on the page. Shadows are restrained and standardized to exactly two tokens—one subtle downward shadow for grounded interactive surfaces, and one omnidirectional shadow for floating layers.

### Shadow Vocabulary
- **Subtle Surface Shadow (`--shadow-sm`)** (`0 4px 6px -2px rgba(45, 35, 20, 0.08)` light / `0 4px 6px -2px rgba(0, 0, 0, 0.5)` dark): Grounded lift for interactive cards, dropdowns, and elevated buttons.
- **Omnidirectional Elevated Shadow (`--shadow-lg`)** (`0 0 16px 2px rgba(45, 35, 20, 0.08), 0 8px 24px -2px rgba(45, 35, 20, 0.12)` light / `0 0 20px 3px rgba(0, 0, 0, 0.55), 0 10px 30px -2px rgba(0, 0, 0, 0.75)` dark): Floating layers—modals, date pickers, popovers, and the AI assistant panel.

### Named Rules
- **The Two-Shadow Ceiling.** Only `--shadow-sm` and `--shadow-lg` belong in the system. Resting content cards remain flat or use subtle border shifts on hover; heavy ambient shadows are reserved exclusively for overlays that sit above the workspace.

## Shapes

Corner geometry is soft, approachable, and strictly proportional to element height so nested components nest concentrically without awkward visual pinching.

- **Large (`--radius-lg`, `16px`)**: Elements taller than `40px` — food diary cards, KPI cards (`rounded-2xl`), modals, dialogs, and segmented navigation containers.
- **Default (`--radius-default` / `--radius`, `14px`)**: `40px`-tall primary controls and search bars.
- **Medium (`--radius-md`, `12px`)**: `36px`-tall medium buttons, header utility buttons, inputs, and active navigation pills (`rounded-xl`).
- **Small (`--radius-sm`, `10px`)**: `32px`-tall compact buttons, nutrient badges, and filter chips.
- **Borders**: Crisp `1px` strokes using `--border` at rest (often `border-border/80` for softness) shifting to `--border-active` or tinted `--accent-base` on hover/focus.

## Components

Components are tactile yet restrained, using soft corner radii, subtle hover transitions, and clear focus rings (`ring-ring/50`).

### Buttons
Tactile, pill-adjacent controls with clear hierarchy across primary, outline, secondary, ghost, and destructive roles.
- **Shape:** Proportional to height (`14px` at `40px`, `12px` at `36px`, `10px` at `32px`). *(Note: `button.tsx` currently uses shadcn `h-9`/`h-8`/`h-10` with `rounded-md`; align to the height-radius contract during polish passes.)*
- **Primary:** Fresh Herb fill (`--accent-base`), Warm Parchment text (`--bg-light`), `px-4`, subtle opacity/tone shift on hover (`--accent-active`).
- **Outline / Secondary:** Warm Parchment or Warm Stone background with `1px` `--border`, shifting to subtle Fresh Herb tint (`hover:border-primary/40 hover:bg-primary/5`) on header/utility actions.
- **Destructive:** Terracotta fill (`--destructive-base`) with light ink; icon-only logout/delete triggers stay muted ghost buttons until hover (`hover:text-destructive`).

### Cards / Containers
Quiet, grounded containers that let food entries and numbers breathe.
- **Corner Style:** Softly rounded (`16px` / `--radius-lg`).
- **Background:** Warm Parchment (`--bg-light` / `bg-card`) on light mode, Obsidian Base on dark mode.
- **Border & Shadow:** `1px` `border-border/80`, minimal resting shadow (`shadow-xs` / `--shadow-sm`), subtle border highlight on hover.
- **Internal Padding:** `16px` (`p-4`) for compact KPI cards; `24px` (`py-6 px-6`) for standard `Card` containers.

### Inputs / Fields
Clean, low-noise entry fields built for fast logging.
- **Style:** `36px` (`h-9`) default height, `12px` (`--radius-md`) radius, `1px` `--border`, transparent/parchment fill (`dark:bg-input/30`), `px-3 py-1`.
- **Focus:** `border-ring` with a soft `3px` Fresh Herb ring (`ring-ring/50`).
- **Error / Disabled:** `aria-invalid` shifts border and ring to `--destructive-base`; disabled controls step down to `50%` opacity.

### Navigation
Compact segmented pill navigation in the desktop header and clean stacked drawer on mobile.
- **Desktop Track:** Warm Stone container (`bg-muted/40 border border-border/50 rounded-2xl p-1`) holding `rounded-xl` links.
- **Active State:** Lifts onto Warm Parchment (`bg-background text-primary shadow-xs border border-border/60`) with `12px` semibold labels and `14px` Lucide icons.
- **Mobile Drawer:** Full-width translucent dropdown with `py-2.5` touch-friendly rows and tinted primary active state (`bg-primary/10 text-primary`).

### Modals & Dialogs
Focused overlays for logging meals, editing goals, and authentication.
- **Backdrop:** `bg-black/60 backdrop-blur-sm`.
- **Surface:** `bg-background` with subtle border (`border-border/50`), elevated shadow, `16px` radius on desktop, and optional `fullScreenMobile` (`100dvh`, `rounded-none`) for complex mobile flows like adding food.

### Signature Component: KPI Stat Card & AI Assistant Panel
- **KPI Stat Cards (`DashboardStatsBanner`)**: `16px` rounded cards pairing an uppercase `12px` muted label and `32px` tinted icon chip at top with a bold `24–30px` metric and muted unit at bottom; deficit metrics use `--color-status-deficit`.
- **AI Assistant (`AIChatSidebar`)**: Docked split-pane chat on desktop and fullscreen modal on mobile, triggered via the header `Sparkles` pill button with active Fresh Herb tint.

## Do's and Don'ts

### Do:
- **Do** use semantic CSS variables (`bg-background`, `bg-card`, `text-foreground`, `text-muted-foreground`, `text-status-deficit`) for every surface, ink, and chart series.
- **Do** match border radius strictly to element height (`10px` for `32px`, `12px` for `36px`, `14px` for `40px`, `16px` for `> 40px`).
- **Do** keep charts and macro breakdowns restrained by mapping Protein, Carbs, Fat, and Fiber to the neutral ink/border scale and reserving Fresh Herb Green for Calories and Deficit.
- **Do** verify every screen and component in both Ukrainian (`uk`) and English (`en`), and in both Light and Dark themes.
- **Do** keep modals mobile-friendly using `fullScreenMobile` when a dialog contains forms, search lists, or multi-step inputs.

### Don't:
- **Don't** introduce pure `#ffffff` backgrounds, cool blue-grays (`bg-slate-*`, `bg-zinc-*`), or arbitrary hardcoded hex colors.
- **Don't** add loud fitness-app aesthetics—rainbow macro charts, neon gradients, heavy drop shadows on resting cards, or cluttered motivational badges.
- **Don't** use more than the two defined shadow tokens (`--shadow-sm` and `--shadow-lg`) or put heavy shadows on flat content cards.
- **Don't** forget Cyrillic text length and fallback rendering when designing compact header pills, KPI labels, or buttons.

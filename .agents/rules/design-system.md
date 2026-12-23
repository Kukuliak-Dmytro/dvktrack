---
trigger: glob
globs: "**/apps/web/src/**/*.tsx, **/apps/web/src/**/*.css, **/apps/web/src/messages/*.json"
description: "dvkTrack UI design system, color tokens, radius hierarchy, modal/input specs, base UI component integrity, i18n parity, and browser support rules."
---

# dvkTrack — Design System & UI Rules

## 1. Height & Border Radius Hierarchy

Bind border radius strictly to element height across inputs, cards, dialogs, and controls:

| Element Height | Border Radius | Token Variable | Tailwind Class | Examples |
| :--- | :--- | :--- | :--- | :--- |
| **> 40px** | **16px** | `--radius-lg` | `rounded-[16px]` | Cards, modals, dialogs, 44–48px containers |
| **40px** | **14px** | `--radius-default` / `--radius` | `rounded-[14px]` | Large buttons (`size="lg"`), primary CTAs, search bar |
| **36px** | **12px** | `--radius-md` | `rounded-[12px]` | Default buttons (`size="default"`), inputs, textareas, tabs |
| **32px** | **10px** | `--radius-sm` | `rounded-[10px]` | Small buttons (`size="sm"`), badges, filter chips |

## 2. Buttons (`apps/web/src/components/ui/button.tsx`)

Use only the canonical `variant` and `size` values implemented in `button.tsx` (there is **no** `size="md"`):
- **`variant`**: `"default" | "destructive" | "outline" | "secondary" | "ghost" | "link" | "mutedLink" | "none"`
- **`size`**:
  - `"lg"` (40px): `h-10 px-6`
  - `"default"` (36px): `h-9 px-4 py-2`
  - `"sm"` (32px): `h-8 gap-1.5 px-3`
  - Icon sizes: `"icon"` (`size-9`), `"icon-sm"` (`size-8`), `"icon-lg"` (`size-10`)
- **`mutedLink`**: inline muted text link (`h-auto px-0 py-0 pb-0.5 rounded-none`) with hover underline border.

## 3. Color Tokens & Dark Mode (`apps/web/src/app/globals.css`)

Always use CSS variable tokens defined in `apps/web/src/app/globals.css` — **never** hardcode hex values or generic Tailwind palette classes (`bg-zinc-900`, `text-gray-500`).

- **Surfaces & Borders**: `--bg-light`, `--bg-light-active`, `--bg-dark`, `--bg-dark-active`, `--border`, `--border-active`
- **Typography Inks**: `--ink-primary`, `--ink-secondary`, `--ink-tertiary`
- **Semantic Palettes** (4 steps each: `-base`, `-active`, `-container`, `-container-active`): `--accent-*` (Fresh Herb Green / Dark Cyber Lime), `--destructive-*`, `--warning-*`, `--success-*`
- **Dark Mode Rule** (`.dark`, `[data-theme="dark"]`): Preserve Hue and Saturation and invert Lightness ($L_{\text{dark}} = 100 - L_{\text{light}}$), except `--accent-base` (`hsl(83, 78%, 55%)`) for dark-background legibility.
- **Nutrition Tokens**:
  - Calories: `--color-calories` → `var(--accent-base)`
  - Protein: `--color-protein` → `var(--ink-primary)`
  - Carbs: `--color-carbs` → `var(--ink-secondary)`
  - Fat: `--color-fat` → `var(--ink-tertiary)`
  - Fiber: `--color-fiber` → `var(--border-active)`
  - Balance states: deficit `var(--accent-base)`, maintenance `var(--warning-base)`, surplus `var(--destructive-base)`.

## 4. Shadows, Spacing & Brand Logo

- **Shadows** (only two permitted): `--shadow-sm` (buttons, cards, dropdowns, rows) and `--shadow-lg` (AI panel, modals, dialogs, pickers).
- **Spacing tokens**: `--space-1` (4px), `--space-2` (8px), `--space-4` (16px), `--space-6` (24px), `--space-12` (48px), `--space-16` (64px).
- **Brand Logo** (`apps/web/src/components/ui/dvk-logo.tsx`): `<DvkLogo color="var(--accent-base)" className="h-8 w-auto" />` (header) and `<DvkIcon color="var(--accent-base)" className="h-6 w-6" />` (compact/mobile).

## 5. Modals & Dialogs (`DialogContent`)

- **Spacing**: `p-4` (16px outer padding), `gap-4` / `space-y-4` (16px between header, sections, footer), `gap-2` / `space-y-2` (8px between `<Label>` and control).
- **Typography**: `DialogTitle` `text-base font-semibold` (16px), `DialogDescription` `text-sm text-muted-foreground` (14px), `<Label>` `text-xs font-medium` (12px).

## 6. Inputs, Base Component Integrity, Copy & Browser Support

- **Input** (`apps/web/src/components/ui/input.tsx`): `h-9` (36px), `rounded-[12px]`. Always use `variant="number"` for weights, calories, and macros (`min={0}`, `step="any"`, `inputMode="decimal"`, `tabular-nums`, blocks `-`/`e`/`E`).
- **Textarea** (`apps/web/src/components/ui/textarea.tsx`): `resize-none`, `field-sizing-content`, `min-h-9`, `rounded-[12px]`.
- **Reuse Base Primitives As-Is**: Always reuse components from `apps/web/src/components/ui/` unchanged. Only edit files in `apps/web/src/components/ui/` when explicitly requested. Never override base height, radius, padding, or typography via `className` without an explicit layout reason (e.g., `pr-8` for a trailing unit or `w-full`).
- **Concise UI Copy**: Avoid parentheses `(...)` and redundant explanations in labels, buttons, badges, and headings (e.g., `Archive` not `To archive (eaten)`, `Protein` not `Protein (g)`, `Description` not `Description (optional)`).
- **Bilingual Parity**: Always update both `apps/web/src/messages/uk.json` and `apps/web/src/messages/en.json` together when adding, renaming, or removing UI keys.
- **Browser Support**: Target modern evergreen browsers. Baseline Newly Available features are allowed with lightweight progressive enhancement (no heavy polyfills or extra dependencies).

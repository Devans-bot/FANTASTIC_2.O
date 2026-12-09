# Fantastic_2.O — Design System Foundation

This document defines the visual tokens, typography, theme system, and component styling rules for **Fantastic_2.O**. All future UI steps must follow these tokens and conventions.

## Aesthetic Direction
- **Tone**: Minimal, warm, editorial off-white paper in light mode; warm charcoal ink in dark mode. Never use pure `#FFFFFF` or `#000000`.
- **Elevation**: Hairline `1px` borders (`--border`, `--border-strong`) instead of heavy drop shadows. Use `--shadow-sm` sparingly in light mode (`none` in dark mode).
- **Accent**: One calm teal-green accent (`--accent`) for primary actions, active navigation, and focus rings.

---

## Color Tokens

Defined in `app/globals.css` under `:root` (light) and `[data-theme="dark"]`, and mapped into Tailwind CSS via `tailwind.config.ts`.

| Token | Light | Dark | Tailwind Utility Examples | Usage |
|---|---|---|---|---|
| `--bg` | `#F4F2EE` | `#141311` | `bg-background`, `bg-bg` | Page canvas background |
| `--surface` | `#FBFAF8` | `#1C1B18` | `bg-surface` | Cards, tables, inputs, modals, headers |
| `--surface-2` | `#EFECE6` | `#25231F` | `bg-surface-2` | Table headers, secondary panels, hover states |
| `--border` | `#E4E0D8` | `#2E2C27` | `border-border`, `divide-border` | Hairline dividers and card borders |
| `--border-strong` | `#D3CEC4` | `#3C3A33` | `border-border-strong` | Form input borders, outline buttons |
| `--text` | `#1F1D1A` | `#ECE8E0` | `text-foreground`, `text-text` | Primary body text and headings |
| `--text-muted` | `#6F6A62` | `#A19B90` | `text-muted` | Secondary copy, table labels, metadata |
| `--text-faint` | `#9A948A` | `#7A756B` | `text-faint` | Placeholders, disabled text, subtle icons |
| `--accent` | `#1F6F5F` | `#5BC0A8` | `bg-accent`, `text-accent`, `border-accent` | Primary buttons, active tabs, links |
| `--accent-hover` | `#185A4D` | `#7ACFBB` | `hover:bg-accent-hover` | Hover state for primary accent |
| `--accent-soft` | `#DCEBE6` | `#1E3A33` | `bg-accent-soft` | Subtle accent highlights, selection, badges |
| `--accent-fg` | `#F7FBF9` | `#0F1412` | `text-accent-fg` | Text/icons on solid `--accent` or status fills |
| `--ring` | `rgba(31,111,95,.28)` | `rgba(91,192,168,.35)` | `focus:ring-ring` | Focus rings (`focus-visible:ring-2`) |
| `--success` / `--success-soft` | `#2F7D5B` / `#DDEEE4` | `#5CB88A` / `#1D3328` | `text-success`, `bg-success-soft` | Approved / Open / Completed status |
| `--warning` / `--warning-soft` | `#A8741A` / `#F4E7CC` | `#D9A441` / `#3A2F17` | `text-warning`, `bg-warning-soft` | Pending / Hidden / Locked notices |
| `--danger` / `--danger-soft` | `#B4443A` / `#F3DAD6` | `#E07A70` / `#3D1F1C` | `text-danger`, `bg-danger-soft` | Errors, destructive actions, Full ASINs |
| `--info` / `--info-soft` | `#3F6FA8` / `#DCE6F2` | `#7FA6D6` / `#1C2A3B` | `text-info`, `bg-info-soft` | Informational notices |

---

## Typography

Loaded via `next/font/google` in `app/layout.tsx`:
- **Sans (`--font-sans`)**: `Manrope` (weights `400`, `500`, `600`, `700`) — default UI font (`font-sans`).
- **Mono (`--font-mono`)**: `JetBrains Mono` (weights `400`, `500`, `600`, `700`) — `font-mono`.

### Type Scale & Rules
- **Body**: `15px` / line-height `1.55`.
- **Headings (`h1`–`h6`)**: font-weight `600`, letter-spacing `-0.01em`.
  - `h1`: `28px` (`text-[28px]`)
  - `h2`: `20px` (`text-[20px]`)
- **Form Labels**: `13px` (`text-[13px]`), font-weight `500`.
- **Monospace (`font-mono tabular-nums`)**: Required for **ASINs**, **order IDs**, **submission counts** (`3/6`), and **currency amounts** (`₹`).

---

## Radii, Spacing & Motion

- **Radii**:
  - `--r-sm`: `8px` (`rounded-sm`) — inputs, compact buttons, inline controls
  - `--r-md`: `10px` (`rounded-md`) — primary buttons, dropdown menus, dialogs
  - `--r-lg`: `14px` (`rounded-lg`) — cards, tables, modals, form containers
- **Spacing**: Standard `4px` base scale (`p-4` = 16px, `gap-3` = 12px, `space-y-6` = 24px).
- **Shadows**: `--shadow-sm` (`0 1px 2px rgba(0,0,0,.04)` in light, `none` in dark).
- **Transitions**: `150ms ease` on interactive color/border/shadow properties. Respects `@media (prefers-reduced-motion: reduce)`.
- **Browser Chrome**: `color-scheme` set per theme; `::selection` uses `--accent-soft`; thin scrollbars styled with `--border-strong`.

---

## Theme Switching

- Controlled by `data-theme="light" | "dark"` on `<html>`.
- Persisted in `localStorage` under key `"f2o-theme"` (`"light" | "dark" | "system"`, default `"system"`).
- Pre-hydration inline script in `app/layout.tsx` sets `data-theme` before first paint to prevent FOUC.
- `components/common/ThemeToggle.tsx` provides quick light/dark toggle + dropdown menu with `Light`, `Dark`, and `System` options.

---

## Do / Don't

### Do
- Use semantic tokens (`bg-surface`, `text-foreground`, `text-muted`, `border-border`, `bg-accent`) for all new and updated components.
- Use `font-mono tabular-nums` for ASINs, order IDs, slot counters, and rupee amounts.
- Use `focus-visible:ring-2 focus-visible:ring-ring` for keyboard focus indicators.
- Keep cards and tables flat with `1px` `border-border` and generous padding (`p-5` / `p-6`).

### Don't
- Never hard-code `bg-white`, `bg-black`, `gray-*`, `indigo-*`, `red-*`, `green-*`, or `amber-*` classes.
- Never use heavy drop shadows (`shadow-lg`, `shadow-xl`, `shadow-2xl`).
- Never omit `data-theme` compatibility or introduce theme-breaking inline hex colors.

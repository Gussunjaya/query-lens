# Design System & UI/UX Specification — QueryLens

## 1. Aesthetic Direction

**Clean SaaS (Linear / Vercel style):** crisp 1px borders, generous whitespace, high legibility, disciplined typography, and a single professional accent color. Explicitly NO neon purple gradients, NO glassmorphic clutter, NO decorative floating blobs, and NO generic AI template chrome.

## 2. Color Tokens (Light Default / Dark Toggle)

| Token | Light Mode (`:root`) | Dark Mode (`.dark`) | Usage |
| :--- | :--- | :--- | :--- |
| `--bg-canvas` | `#F8FAFC` | `#09090B` | Main workspace background |
| `--bg-surface` | `#FFFFFF` | `#111318` | Cards, modals, drawers, topbar |
| `--bg-subtle` | `#F1F5F9` | `#181B22` | Secondary pills, table headers, input backgrounds |
| `--border-default` | `#E2E8F0` | `#27272A` | Crisp 1px structural borders |
| `--border-strong` | `#CBD5E1` | `#3F3F46` | Hover / active focus borders |
| `--text-primary` | `#0F172A` | `#F8FAFC` | Headings, KPI figures, primary body |
| `--text-secondary` | `#475569` | `#A1A1AA` | Descriptions, axis labels, metadata |
| `--text-muted` | `#64748B` | `#71717A` | Placeholders, helper hints |
| `--accent` | `#059669` | `#10B981` | Emerald primary accent (CTAs, active states, focus rings) |
| `--accent-hover` | `#047857` | `#34D399` | Hover accent |
| `--accent-soft` | `#ECFDF5` | `#064E3B` | Subtle accent badge/pill background |
| `--danger` | `#DC2626` | `#F87171` | Error states & destructive confirmation |
| `--warning` | `#D97706` | `#FBBF24` | Retry / quota notices |

### Curated 5-Color Chart Palette
1. `#059669` (Emerald — primary series)
2. `#2563EB` (Blue — secondary series)
3. `#D97706` (Amber — tertiary series)
4. `#E11D48` (Rose — contrast series)
5. `#0891B2` (Cyan — fifth series)

All series meet strong figure-ground contrast on both `#FFFFFF` and `#111318`.

## 3. Typography

- **UI Sans:** `Plus Jakarta Sans` (loaded via `next/font/google`), clean humanist legibility for bilingual EN/ID copy.
- **Mono:** `JetBrains Mono` (loaded via `next/font/google`), used for KPI numerals, SQL previews, schema column aliases, and table figures.
- **Tabular Numerals:** Apply `font-variant-numeric: tabular-nums` to all KPIs, axis ticks, tooltips, row counts, and Data Explorer numeric columns.
- **Microcopy Standards:** Proper ellipsis `…` (`Loading…`, `Planning…`), active voice button labels (`Pin to Dashboard`, `Save API Key`, `Export PDF`), sentence case for labels, and `translate="no"` on brand name and SQL tokens.

## 4. Layout & Sitemap

### Landing State (`/`, no active dataset)
```text
+------------------------------------------------------------------------+
| [QueryLens]                                [BYOK] [EN|ID] [Theme]      |
+------------------------------------------------------------------------+
|  Ask questions directly against your spreadsheets.                     |
|  [Shield] 100% processed in your browser · Raw rows never leave.       |
|                                                                        |
|  +------------------------------------------------------------------+  |
|  |       Drop a .csv or .xlsx file here (max 25 MB, 150k rows)      |  |
|  |                      [ Choose File ]                             |  |
|  +------------------------------------------------------------------+  |
|                                                                        |
|  Try a sample dataset                                                  |
|  +----------------------+ +----------------------+ +-----------------+ |
|  | Cafe & Retail ID     | | Global E-Commerce    | | Bali Tourism    | |
|  | IDR · 320 rows       | | USD · 320 rows       | | IDR · 300 rows  | |
|  +----------------------+ +----------------------+ +-----------------+ |
+------------------------------------------------------------------------+
```

### Active Workspace (`/`, dataset loaded)
- **Topbar (`56px` sticky):** Brand mark, active dataset filename + **Data Quality badge** (opens Schema Inspector modal), Switch Dataset button, Export PDF button, BYOK Key status button, ID/EN toggle, Dark/Light toggle, AI Drawer collapse button.
- **Desktop Split-Screen (`lg:` and up):**
  - Left (~65%, flexible `min-w-0`): Tab bar (`Dashboard` | `Data Explorer`), scrollable canvas with Auto-KPI row (4 cols), Auto-Charts 2-col grid, and Pinned AI Insights section.
  - Right (~35%, collapsible `380px–460px`): Full-height **AI Analyst Drawer** with suggested question chips, scrollable thread, inline chart preview + actions, and sticky composer with 300-char counter.
- **Mobile (`< lg`):** Stacked segmented tabs (`Dashboard` | `Data Explorer` | `AI Analyst`) keeping single-column readability with zero horizontal overflow.

## 5. Recharts Styling Rules

- Wrap every chart in `<ChartErrorBoundary>` and `<ResponsiveContainer width="100%" height={260}>`.
- Horizontal hairline gridlines only (`strokeDasharray="3 3"`, vertical gridlines off).
- Clean custom tooltips with `tabular-nums`, `Intl.NumberFormat`, subtle 1px border, and matching surface background.
- Truncate long category labels cleanly; keep axis text at `11px`–`12px` `--text-secondary`.
- Fall back gracefully to a compact table view when result data lacks numeric Y columns.

## 6. Accessibility & Motion

- Visible keyboard focus (`focus-visible:ring-2 focus-visible:ring-emerald-500`) on every button, tab, chip, and input.
- Explicit `aria-label` on all icon-only buttons; decorative icons carry `aria-hidden="true"`.
- `aria-live="polite"` on ingestion status, AI step progress, and toast/copy confirmations.
- `overscroll-behavior: contain` on modals/drawers.
- Explicit CSS transition properties only (never `transition: all`); honor `@media (prefers-reduced-motion: reduce)`.
- `<html class="dark">` sets `color-scheme: dark` for native scrollbars and form controls.

## 7. Print-to-PDF Executive Report (`@media print`)

- `@page { margin: 14mm; size: A4 landscape; }` (clean fit for KPI row + 2-col chart grid).
- Force `#FFFFFF` background, `#0F172A` primary text, `#E2E8F0` borders, and `color-scheme: light` even when Dark Mode is active on screen.
- Hide `.no-print` chrome (Topbar controls, AI Analyst drawer, Data Explorer tab, action buttons inside cards).
- Reveal `PrintReportHeader` (`hidden print:block`) with brand name, dataset name, generated timestamp (`Intl.DateTimeFormat`), row/column counts, and cleaning summary.
- Apply `break-inside: avoid` on every KPI card, chart card, and insight callout so nothing splits awkwardly across pages.

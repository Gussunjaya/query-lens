# Design System & UI/UX Specification — QueryLens

## 1. Aesthetic Direction

**Editorial Instrument (Clean SaaS):** crisp 1px hairline borders, single elevation layer, warm stone-paper light surfaces paired with deep carbon dark surfaces, restrained Emerald accent, and zero AI-template chrome (no floating pill eyebrows, no dot-grid wallpaper, no neon purple gradients, no disconnected identical icon-card grids).

## 2. Bespoke Brand Mark

- **`BrandLogo` (`src/components/BrandLogo.tsx`) & Favicon (`src/app/icon.svg`):** Geometric optical aperture viewfinder framing 3 ascending analytical data bars with an emerald focal bar and highlight dot. Crisp at 16px–64px in both Light and Dark Mode.

## 3. Color Tokens (Warm Stone Light Default / Carbon Dark Toggle)

| Token | Light Mode (`:root`) | Dark Mode (`.dark`) | Usage |
| :--- | :--- | :--- | :--- |
| `--bg-canvas` | `#FAFAF9` | `#0A0B0A` | Main workspace background |
| `--bg-surface` | `#FFFFFF` | `#121412` | Cards, ledger surfaces, topbar, modals |
| `--bg-subtle` | `#F4F4F1` | `#191C1A` | Inset trays, table headers, recessed chrome |
| `--border-default` | `#E4E4DF` | `#262927` | Crisp 1px structural hairlines |
| `--border-strong` | `#CFCFC8` | `#3A3F3B` | Hover / active focus borders |
| `--text-primary` | `#111211` | `#F4F5F4` | Headings, KPI figures, primary body |
| `--text-secondary` | `#525451` | `#9EA4A0` | Descriptions, axis labels, metadata |
| `--text-muted` | `#767874` | `#717773` | Helper hints, tertiary metadata |
| `--accent` | `#047857` | `#10B981` | Emerald primary accent (CTAs, active states) |
| `--accent-soft` | `#ECFDF5` | `#052E22` | Subtle accent badge/pill background |
| `--danger` | `#DC2626` | `#F87171` | Error states |
| `--warning` | `#B45309` | `#FBBF24` | Retry / quota notices |

### Curated 5-Color Chart Palette
- Light: `#047857`, `#1D4ED8`, `#B45309`, `#BE123C`, `#0E7490`
- Dark: `#10B981`, `#60A5FA`, `#FBBF24`, `#FB7185`, `#22D3EE`

## 4. Typography

- **UI Sans:** `Geist` (loaded via `next/font/google`)
- **Mono:** `Geist Mono` (loaded via `next/font/google`) for KPI numerals, SQL previews, schema aliases, and table figures with `font-variant-numeric: tabular-nums`.
- **Locale-Aware Number Formatting:**
  - `EN`: `K` / `M` / `B`, `Aug 2026`, `Aug 9, 2026`
  - `ID`: `rb` / `jt` / `miliar`, `Agu 2026`, `9 Agu 2026`

## 5. Layout Architecture

- **Landing State (`/`):** Asymmetric 12-column Editorial Instrument layout (`lg:col-span-7` bold headline + tactile Data Intake Workbench dropzone with integrated spec/privacy strip | `lg:col-span-5` hairline-divided Sample Dataset Ledger + 2-row Architecture Trust Spec).
- **Active Workspace (`/`):**
  - Sticky `56px` Topbar with `<BrandLogo />`, dataset breadcrumb, Data Quality badge, Switch Dataset, Export PDF, BYOK, sliding EN/ID toggle, Lumi mode toggle, Dark/Light toggle, and AI panel collapse toggle.
  - Left (~65%): Unified **Connected Metric Rail** (4 KPI cells divided by 1px hairlines inside one enclosure), Recharts Overview Charts grid, Pinned AI Insights section, and secondary **Data Explorer** tab.
  - Right (~35%, collapsible): Recessed **AI Analyst** drawer with `Ctrl+K` / `Cmd+K` focus shortcut.
  - Mobile (`< lg`): Stacked segmented tabs (`Dashboard` | `Data Explorer` | `AI Analyst`).

## 6. Signature Mascot — Lumi the Data Duck (`src/components/DataDuckPet.tsx`)

- Minimal geometric vector duck mascot aligned with DuckDB's duck heritage, hidden automatically in `@media print` (`.no-print`), honoring `prefers-reduced-motion`.
- **Floor Patrol (`roam`):** Autonomously waddles along the bottom baseline with alternating animated duck feet, ground contact shadow, horizontal drag-and-toss (`drag="x"`), cursor-tracking pupils, and idle nap with floating `z` strokes.
- **Topbar Peek (`bar`):** Hops up and grips the bottom edge of the sticky Topbar, putting on emerald analyst glasses whenever DuckDB loads or AI SQL runs.
- **Hidden (`hidden`):** Collapses cleanly to a subtle chip / Topbar toggle.

## 7. Print-to-PDF Executive Report (`@media print`)

- `@page { margin: 12mm; size: A4 landscape; }`
- Forces white `#FFFFFF` background and dark `#111211` ink even when Dark Mode is active.
- Hides `.no-print` chrome (Topbar, AI Analyst drawer, Lumi companion, card action buttons).
- Reveals `PrintReportHeader` with bespoke `<BrandLogo />`, dataset metadata, and generated date.
- Enforces `break-inside: avoid` on KPI rail, charts, and insights.

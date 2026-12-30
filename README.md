<div align="center">

<img src="./src/app/icon.svg" width="56" height="56" alt="QueryLens logo" />

# QueryLens

**Privacy-first, zero-login "Talk-to-Your-Data" AI Business Intelligence Dashboard.**

Drop any CSV or Excel file — or explore 3 built-in business datasets — for instant KPIs, interactive charts, SQL-backed AI insights, and executive PDF reports. **100% of raw row processing runs inside your browser via DuckDB-Wasm.**

[![License: MIT](https://img.shields.io/badge/License-MIT-047857.svg)](./LICENSE)
[![Next.js 15](https://img.shields.io/badge/Next.js-15-111211?logo=next.js)](https://nextjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![DuckDB-Wasm](https://img.shields.io/badge/DuckDB--Wasm-In--Browser-FFF000?logo=duckdb&logoColor=111211)](https://duckdb.org/)
[![Gemini 2.5 Flash](https://img.shields.io/badge/Gemini-2.5%20Flash-4285F4?logo=google&logoColor=white)](https://ai.google.dev/)
[![CI](https://github.com/Gussunjaya/query-lens/actions/workflows/ci.yml/badge.svg)](https://github.com/Gussunjaya/query-lens/actions/workflows/ci.yml)

**Live Demo:** [query-lens-two.vercel.app](https://query-lens-two.vercel.app) · **Repository:** [github.com/Gussunjaya/query-lens](https://github.com/Gussunjaya/query-lens)

</div>

---

## Preview

### Landing — Editorial Data Intake & Sample Dataset Ledger
![QueryLens landing page](./docs/assets/screenshot-landing.png)

### Workspace — Light Mode (Connected KPI Rail, Charts & AI Analyst)
![QueryLens workspace light mode](./docs/assets/screenshot-dashboard.png)

### Workspace — Dark Mode (with Lumi peeking from the Topbar)
![QueryLens workspace dark mode](./docs/assets/screenshot-dark.png)

---

## How It Works

**Core Architectural Invariant:** Raw dataset rows **never** leave the browser. Gemini only plans read-only SQL from column schema metadata (and summarizes up to 20 aggregated result rows). All arithmetic, grouping, sorting, and filtering run deterministically inside **DuckDB-Wasm**.

```mermaid
flowchart LR
    File["CSV / XLSX Upload\n(or 1-Click Demo)"] --> Clean["Auto-Clean &\nSchema Profiler"]
    Clean --> Duck["DuckDB-Wasm Web Worker\n(active_dataset)"]
    Duck --> Auto["Auto-KPIs &\nOverview Charts"]
    Duck -->|"Schema + <=5 samples/col"| Plan["POST /api/ai/plan\n(Gemini 2.5 Flash)"]
    Plan --> Guard["SQL Read-Only Guard\n(Server + Client)"]
    Guard --> Duck
    Duck -->|"Top <=20 aggregated rows"| Insight["POST /api/ai/insight\n(2-3 sentence narrative)"]
    Duck --> UI["Recharts · Explorer · PDF"]
    Insight --> UI
```

---

## Features

| Feature | Details |
| :--- | :--- |
| **Zero-Login Local Engine** | Drag-and-drop `.csv` / `.xlsx` (up to **25 MB**, **150,000 rows**, **100 columns**) processed via self-hosted **DuckDB-Wasm Web Worker** (`public/duckdb/`, zero external CDNs). |
| **3 Realistic Demo Datasets** | `cafe-retail-id.csv` (IDR), `ecommerce-global.csv` (USD), and `bali-tourism-ops.csv` (IDR) ready in 1 click. |
| **Auto-Clean & Schema Inspector** | Sanitizes column aliases for SQL, cleans formatted currency strings (`Rp 42.000`, `$1,249.50`, `-$54.21`, `(500)`), infers dates/numbers/categories, counts nulls, and displays a Data Quality badge + Schema Inspector modal. |
| **Instant Auto-KPIs & Charts** | Unified Connected Metric Rail (up to 4 KPIs with count-up animation) + 2–3 Recharts visualizations wrapped in `<ChartErrorBoundary>`. |
| **Split-Screen AI Analyst** | Context-aware suggestions, Gemini 2.5 Flash structured JSON SQL plans, silent **2x SQL auto-retry**, **Pin to Dashboard**, **Inspect SQL & Table**, **Copy SQL**, **Download Safe CSV**, and `Ctrl+K` / `Cmd+K` composer shortcut. |
| **Data Explorer** | Paginated, searchable, sortable raw table queried directly from DuckDB-Wasm. |
| **Bilingual (`EN` / `ID`) & Theme** | Instant client-side language and Light/Dark switching without route reloads, including localized units (`K/M/B` vs `rb/jt/miliar`) and date labels (`Aug 2026` vs `Agu 2026`). |
| **Executive Print-to-PDF** | Dedicated `@media print` A4 landscape layout forcing crisp white paper, hiding UI chrome, and applying `break-inside: avoid` on KPIs, charts, and insights. |
| **Quota Protection & BYOK** | Upstash Redis IP rate limiting (15 queries/day demo mode, safe in-memory fallback in dev) plus a **Bring Your Own Key** modal with a 3-step Google AI Studio guide (`sessionStorage` only). |
| **Lumi — Interactive Data Duck** | Minimal geometric DuckDB mascot that autonomously waddles across the bottom floor, can be dragged horizontally, naps when idle, peeks down from the Topbar (`Peek on bar`), wears analyst glasses when SQL runs, and hides automatically when printing PDF. |

---

## Privacy & Security Model

- **SQL Read-Only Guardrail** (server + client): Allows only single-statement `SELECT` / `WITH ... SELECT` referencing `active_dataset`; blocks `;`, `/*` comments, DDL/DML, `COPY`, `ATTACH`, `PRAGMA`, `read_csv`, `httpfs`; auto-appends/clamps `LIMIT 500`.
- **Nonce CSP & Security Headers:** Per-request base64 nonce CSP (`script-src 'self' 'nonce-…' 'wasm-unsafe-eval'`, `worker-src 'self' blob:`, `connect-src 'self'`, `frame-ancestors 'none'`), `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy`, and `Permissions-Policy`.
- **API Abuse Limits:** Same-Origin check, 50 KB max JSON body, 300-char question cap, max 100 columns / 5 samples per column / 6 history turns / 20 insight rows, and 20s upstream timeout.
- **Anti-Prompt Injection & Anti-XSS:** Strict separation of `systemInstruction` and `<untrusted_data>` XML blocks, zero `dangerouslySetInnerHTML`/`eval`, and CSV formula-injection neutralization (`'=` / `'+` / `'-` / `'@`).
- **Secrets & BYOK Isolation:** `GEMINI_API_KEY` and Upstash tokens are strictly server-side; optional BYOK keys stay in `sessionStorage` and are never logged.

---

## Tech Stack

- **Framework:** Next.js 15 (App Router), React 19, TypeScript (`strict: true`)
- **Styling & Motion:** Tailwind CSS v4, `Geist` + `Geist Mono`, `lucide-react`, `motion`
- **Data & Charts:** `@duckdb/duckdb-wasm`, `xlsx` (SheetJS), Recharts, Zustand
- **AI & Validation:** `@google/genai` (`gemini-2.5-flash`), Zod
- **Rate Limiting:** `@upstash/ratelimit`, `@upstash/redis`
- **Testing & CI:** Vitest, Playwright, GitHub Actions

---

## Local Setup

```bash
# 1. Install dependencies (automatically copies DuckDB-Wasm assets into public/duckdb/)
npm install

# 2. Configure optional environment variables
cp .env.example .env.local
# Set GEMINI_API_KEY for server demo mode (optional if users supply their own key via BYOK)

# 3. Start development server
npm run dev
```

### Verification Commands

```bash
npm run typecheck   # TypeScript strict check
npm run lint        # ESLint
npm test            # Vitest unit tests (26 tests)
npm run build       # Production build
npm run test:e2e    # Playwright E2E suite against production build (port 3005)
```

---

## Documentation

- [AGENTS.md](./AGENTS.md) — Engineering invariants & security rules
- [PRD](./docs/PRD.md) — Product scope, personas & acceptance criteria
- [Design System](./docs/DESIGN.md) — Tokens, typography, logo, layout & Lumi specs
- [Architecture](./docs/ARCHITECTURE.md) — System data flow, API contracts & CSP design
- [Roadmap](./docs/ROADMAP.md) — Incremental implementation log

---

## License

Licensed under the [MIT License](./LICENSE) © 2026 Gussunjaya.

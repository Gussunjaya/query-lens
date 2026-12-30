# QueryLens

**Privacy-first, zero-login "Talk-to-Your-Data" AI Business Intelligence Dashboard.**

Drop any CSV or Excel file — or launch one of 3 built-in business datasets — and get instant auto-cleaned KPIs, interactive charts, natural-language SQL analysis, and a print-ready executive PDF report. **100% of raw data processing executes inside your browser via DuckDB-Wasm.**

![QueryLens Dashboard Screenshot Placeholder](./docs/assets/screenshot-dashboard.png)

## Key Features

- **Zero-Login & Browser-Local Engine:** Drag-and-drop `.csv` / `.xlsx` (up to 25 MB / 150,000 rows) processed in a lazy-loaded **DuckDB-Wasm Web Worker**.
- **3 One-Click Demo Datasets:**
  - `cafe-retail-id.csv` — Indonesian Cafe & Retail (IDR)
  - `ecommerce-global.csv` — Global E-Commerce (USD)
  - `bali-tourism-ops.csv` — Bali Tourism & Bookings (IDR)
- **Auto-Clean & Schema Profiler:** Sanitizes column aliases for SQL, cleans currency/separator strings (`Rp 42.000`, `$1,249.50`), infers types, counts nulls, and displays a Data Quality Summary + Inspect Schema drawer.
- **Deterministic Auto-KPIs & Charts:** Instant KPI cards and interactive Recharts visualizations computed before any AI prompt.
- **Split-Screen AI Analyst (Gemini 2.5 Flash):** Schema-aware suggestions, read-only SQL planning with silent 2x auto-retry, Pin-to-Dashboard, Copy SQL, SQL/Table inspection, and CSV formula-safe export.
- **Data Explorer:** Paginated, searchable, sortable raw table powered directly by DuckDB-Wasm.
- **Bilingual (EN / ID) & Light / Dark Mode:** Instant client-side language and theme switching without changing routes.
- **Executive Print-to-PDF Report:** Dedicated `@media print` layout forcing a clean white report background with hidden app chrome and `break-inside: avoid` cards.
- **Quota Protection & BYOK:** Upstash Redis IP rate limiting (15 queries/day demo mode, in-memory fallback in local dev) plus Bring Your Own Key (`sessionStorage` only).

## Privacy & Security Model

- **Raw rows NEVER leave the browser.** `/api/ai/plan` receives only schema metadata + ≤5 sample values/column; `/api/ai/insight` receives only ≤20 aggregated result rows.
- **Strict SQL Read-Only Guard:** Blocks multi-statement `;`, comments, DDL/DML, file/network functions, and enforces `active_dataset` + `LIMIT 500` on both server and client.
- **Defense-in-Depth:** Self-hosted DuckDB-Wasm assets (`/duckdb/*`), per-request nonce CSP headers, Same-Origin checks, 50 KB payload caps, anti-prompt-injection XML framing, CSV formula-injection neutralization, zero `dangerouslySetInnerHTML`, and zero BYOK key logging.

## Tech Stack

- **Framework:** Next.js (App Router), React 19, TypeScript (`strict: true`)
- **Styling & UI:** Tailwind CSS v4, `shadcn/ui`-style primitives, `lucide-react`
- **Charts:** Recharts
- **State:** Zustand
- **In-Browser Data Engine:** `@duckdb/duckdb-wasm` (Web Worker), `xlsx` (SheetJS)
- **AI:** `@google/genai` (`gemini-2.5-flash`, Structured JSON Output)
- **Validation & Rate Limiting:** Zod, `@upstash/ratelimit`, `@upstash/redis`
- **Testing:** Vitest, Playwright

## Local Setup

1. **Install dependencies** (automatically copies DuckDB-Wasm assets into `public/duckdb/`):
   ```bash
   npm install
   ```

2. **Configure environment variables:**
   ```bash
   cp .env.example .env.local
   ```
   Fill in `GEMINI_API_KEY` (optional if using BYOK in the browser UI). `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN` are optional in local dev (falls back to an in-memory rate limiter with a dev-only notice).

3. **Run locally:**
   ```bash
   npm run dev
   ```
   Open `http://localhost:3000`.

## Scripts & Verification

```bash
npm run typecheck   # TypeScript strict check
npm run lint        # ESLint
npm test            # Vitest unit tests
npm run build       # Production build (copies DuckDB assets + next build)
npm run test:e2e    # Playwright E2E suite against production build
```

## Documentation

- [AGENTS.md](./AGENTS.md) — Engineering rules, invariants, and security guardrails
- [PRD](./docs/PRD.md) — Product requirements, scope, and acceptance criteria
- [Design System](./docs/DESIGN.md) — Color tokens, typography, layout, and print specs
- [Architecture](./docs/ARCHITECTURE.md) — Data flow, API contracts, SQL guard, and CSP design
- [Roadmap](./docs/ROADMAP.md) — Incremental Part-by-Part implementation progress

## Demo & Screenshots (Portfolio Placeholders)

- Live Demo URL: _TBD (Vercel deployment)_
- Demo Video / GIF: _TBD_
- Screenshot — Landing & Demo Picker: `./docs/assets/screenshot-landing.png`
- Screenshot — AI Analyst Split-Screen: `./docs/assets/screenshot-dashboard.png`
- Screenshot — Executive PDF Export: `./docs/assets/screenshot-print.png`

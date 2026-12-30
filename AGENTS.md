# AGENTS.md — QueryLens Operating Manual

This file defines non-negotiable engineering rules, architectural invariants, security guardrails, and workflows for AI agents and human contributors working in this repository.

## 1. Core Architectural Invariant

**NEVER send raw dataset rows to the LLM for math, filtering, or aggregation.**

- `POST /api/ai/plan` receives ONLY `ColumnSchema[]` metadata (max 100 columns, max 5 sample values per column) + `rowCount`.
- `POST /api/ai/insight` receives ONLY compact aggregated query results (max 20 rows).
- ALL arithmetic, grouping, sorting, filtering, and KPI calculations MUST execute deterministically inside **DuckDB-Wasm** running in a client-side Web Worker.

## 2. Locked Tech Stack

- **Framework:** Next.js (App Router) + TypeScript (`strict: true`), package manager `npm` (`pnpm` optional if installed locally).
- **UI & Styling:** Tailwind CSS v4 + `shadcn/ui`-style accessible primitives + `lucide-react`.
- **Charts:** `recharts` (responsive containers, tabular numbers, curated 5-color palette).
- **State:** `zustand` (client session only; no backend database).
- **Data Engine:** `@duckdb/duckdb-wasm` in a lazy-loaded Web Worker (self-hosted assets in `public/duckdb/`, never CDN) + `xlsx` (SheetJS) dynamically imported on `.xlsx` upload.
- **AI:** `@google/genai` using `gemini-2.5-flash` with Structured JSON Output.
- **Validation:** `zod` for all API requests/responses and AI structured outputs.
- **Rate Limiting:** `@upstash/ratelimit` + `@upstash/redis` with safe in-memory fallback when env vars are unset in local dev.
- **Testing:** `vitest` (unit) + `@playwright/test` (E2E).

## 3. Coding Conventions

- Zero `any`. Use explicit interfaces, discriminated unions, or `unknown` narrowed by Zod/type guards.
- Modular feature-based structure under `src/features/<feature>/`: `dataset-engine`, `ai-analyst`, `dashboard-canvas`, `pdf-report`.
- Brand name MUST be imported from `src/lib/brand.ts` (`BRAND.name`) so renaming is a single-file change.
- Wrap every dashboard chart card in `<ChartErrorBoundary>`.
- Use `Intl.NumberFormat` and `Intl.DateTimeFormat` with `tabular-nums` on all numeric/date displays.
- Avoid barrel re-export bloat and dynamically import heavy client libraries (`xlsx`, DuckDB-Wasm worker).

## 4. Security Guardrails (Defense-in-Depth)

1. **SQL Read-Only Guard (`src/features/ai-analyst/sql-guard.ts`):**
   - Allow ONLY single-statement `SELECT` or `WITH ... SELECT` referencing `active_dataset` (and declared CTEs).
   - Block `;`, `/*` comments, DDL/DML/system keywords (`DROP`, `DELETE`, `INSERT`, `UPDATE`, `ALTER`, `CREATE`, `ATTACH`, `COPY`, `EXPORT`, `PRAGMA`, `CALL`, `LOAD`, `INSTALL`, `read_csv`, `httpfs`, etc.).
   - Auto-append `LIMIT 500` when missing; clamp explicit `LIMIT > 500` to `500`.
   - Enforce on **both** the server (`/api/ai/plan`) and the client (before DuckDB execution).
2. **CSP & HTTP Headers (`src/lib/security.ts`, `next.config.ts`, `src/middleware.ts`):**
   - Per-request base64 nonce CSP on HTML routes (`script-src 'self' 'nonce-…' 'wasm-unsafe-eval'`, `worker-src 'self' blob:`, `connect-src 'self'`). Never load DuckDB-Wasm from a third-party CDN.
   - `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy: camera=(), microphone=(), geolocation=()`.
3. **API Abuse Limits (`/api/ai/*`):**
   - Same-origin `Origin`/`Referer` check in production (and mismatched explicit `Origin` in dev).
   - 50 KB max JSON body, 300-char max question, 100 max columns, 5 max samples/col, 6 max history turns, 20 max insight rows, 20s upstream timeout.
4. **Anti-Prompt Injection & Anti-XSS:**
   - Separate `systemInstruction` from `<untrusted_data>` XML blocks; treat all CSV headers, sample values, and user questions as untrusted data.
   - Zero `dangerouslySetInnerHTML`, `eval`, or `new Function`. Render all text as React text nodes.
   - Neutralize CSV formula injection (`=`, `+`, `-`, `@`, `\t`, `\r`) on all CSV exports.
5. **Secrets & BYOK Isolation:**
   - `GEMINI_API_KEY`, `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN` are strictly server-only (never `NEXT_PUBLIC_*`).
   - BYOK Gemini keys stay in browser `sessionStorage` only, passed via `x-gemini-api-key` header, NEVER logged on the server.

## 5. Git Workflow

- Follow Conventional Commits (`docs:`, `chore:`, `feat:`, `fix:`, `test:`, `refactor:`).
- Check `git status` before every `git add`. Never commit `.env*`, secrets, `node_modules/`, `.next/`, or `public/duckdb/`.
- Update checkboxes in `docs/ROADMAP.md` as each Part completes and passes verification.

## 6. Installed Agent Skills Checklist

- [x] `vercel-react-best-practices` — no waterfalls, dynamic imports, lean client bundles, `tabular-nums`
- [x] `web-design-guidelines` — accessible labels, `focus-visible`, `prefers-reduced-motion`, `overscroll-behavior: contain`, `Intl.*`, proper `…` ellipsis
- [x] `frontend-design` — Clean SaaS (Linear/Vercel aesthetic), intentional typography, single Emerald accent, zero AI slop
- [x] `webapp-testing` — Playwright E2E against production `next start` server
- [x] `writing-plans` / `executing-plans` — incremental Part-by-Part roadmap and execution
- [x] `systematic-debugging` — root-cause investigation before any fix
- [x] `verification-before-completion` — run fresh `typecheck`, `lint`, `test`, `build`, and `test:e2e` before claiming completion

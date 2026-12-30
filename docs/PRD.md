# Product Requirements Document (PRD) — QueryLens

## 1. Problem Statement

Analysts, founders, and operations managers frequently need fast answers from CSV or Excel exports without waiting on BI pipelines or risking privacy by uploading sensitive raw spreadsheets to third-party servers. Existing AI spreadsheet tools either leak full datasets to LLM context windows, hallucinate arithmetic instead of executing real SQL, or require account registration before users can evaluate them.

**QueryLens** solves this with a zero-login, privacy-first **"Talk-to-Your-Data" AI Business Intelligence workspace** where all data parsing, auto-cleaning, profiling, and SQL aggregation run 100% inside the browser via **DuckDB-Wasm**.

## 2. Target Personas

- **Startup Founder / Ops Lead (Primary):** Wants to drop a messy sales or bookings CSV/XLSX and immediately inspect revenue KPIs, trends, and natural-language answers in Indonesian or English, then export a clean executive PDF report.
- **Data / Product Analyst (Secondary):** Wants transparent, copyable DuckDB SQL, downloadable sanitized CSV results, column schema/null profiling, and a paginated raw Data Explorer to audit every chart.
- **Portfolio Reviewer / Hiring Manager (Showcase Audience):** Evaluates the app in 1 click using built-in realistic datasets (`cafe-retail-id.csv`, `ecommerce-global.csv`, `bali-tourism-ops.csv`) without needing to upload a file or sign up.

## 3. MoSCoW Scope

### Must-Have (MVP)
- **Dataset Landing & Picker:** Drag-and-drop `.csv` / `.xlsx` upload (max 25 MB, 150,000 rows, 100 columns), 3 1-click demo datasets, and a prominent local-privacy badge ("100% processed in your browser").
- **Auto-Clean & Schema Profiler:** Sanitize column names to SQL-safe aliases (preserving original labels), coerce numeric strings (IDR `Rp 42.000`, USD `$1,249.50`, EU separators, percentages, accounting negatives), parse dates, count nulls, and display a **Data Quality Summary badge** + **Inspect Schema** modal.
- **Auto-KPI & Initial Dashboard:** Deterministically compute up to 4 KPI cards and 2–3 interactive Recharts charts immediately on load before any AI chat.
- **Split-Screen AI Analyst & Pin-to-Dashboard:**
  - Auto-generate 3–4 schema-aware suggested questions.
  - Natural language → Gemini 2.5 Flash structured JSON plan → strict read-only SQL guardrail → DuckDB-Wasm Web Worker execution → silent auto-retry (max 2 retries feeding execution error back to Gemini) → interactive chart + 2–3 sentence narrative insight grounded strictly in max 20 aggregated rows.
  - Card actions: **Pin to Dashboard**, **Inspect SQL & Result Table**, **Copy SQL**, **Download Result CSV** (formula-injection sanitized).
- **Executive Print-to-PDF Report:** Dedicated `@media print` white-background report with Executive Report Header, KPI cards, auto-charts, pinned AI charts, narrative insights, and `break-inside: avoid`.
- **Bilingual UI (ID / EN) & Theme Toggle:** Instant client-side Indonesian/English switching without URL route changes; AI responses match the user's question language; Light Mode default + Dark Mode toggle.
- **Quota Protection & BYOK:** Server-side IP rate limit via Upstash Redis (15 AI queries/day per IP; in-memory fallback in local dev) + BYOK modal storing Gemini API key strictly in `sessionStorage`.

### Should-Have
- Secondary **Data Explorer** tab querying DuckDB-Wasm with debounced search, column sorting, and pagination (25 rows/page).
- Active-session chat history and pinned cards preserved during the session and cleanly reset when switching datasets.

### Won't-Have (Strict v1 Non-Goals)
- No user authentication, login, signup, or accounts.
- No server-side database or cloud file storage for uploaded CSV/Excel files.
- No external production database connectors (MySQL, PostgreSQL, BigQuery, etc.).
- No multi-user collaboration or shared live rooms.

## 4. User Journeys

1. **1-Click Demo Evaluation:** User lands on `/` → clicks "Cafe & Retail ID" → DuckDB-Wasm loads CSV locally → Data Quality badge shows cleaned IDR columns & nulls → Auto-KPIs and 3 charts appear immediately.
2. **Custom Spreadsheet Analysis:** User drops a `.xlsx` or `.csv` file → auto-clean runs in browser → user opens Inspect Schema to confirm types & null counts → asks a question in Indonesian or English → views chart, SQL, and grounded insight → pins card to Dashboard.
3. **Executive Export:** User switches to desired locale/theme → clicks **Export PDF** → `@media print` forces crisp white background with dark text, hides topbar/chat chrome, renders Report Header + KPIs + charts + insights.
4. **Quota Exhaustion / BYOK:** User hits demo daily limit (`429`) → BYOK modal opens cleanly → user saves their own Gemini API key into `sessionStorage` → continues querying seamlessly without reloading.

## 5. Edge Cases & Handling

| Edge Case | Expected Behavior |
| :--- | :--- |
| File > 25 MB, > 150,000 rows, or > 100 columns | Reject client-side with clear actionable error; do not freeze browser tab. |
| Messy currency strings (`"Rp 1.850.000"`, `"$1,249.50"`, `"(500)"`, `"12.5%"`) | Coerce cleanly to numeric SQL columns and record in `cleaningSummary.coercedNumericColumns`. |
| Duplicate or SQL-reserved column headers (`Order`, `Select`, `Total ($)`) | Deduplicate and sanitize to unique SQL-safe snake_case aliases while keeping original labels for display. |
| Out-of-scope or jailbreak prompt | Gemini returns `isOutOfScope: true` with polite refusal; DuckDB is never touched. |
| Destructive or invalid SQL generated by LLM | Blocked by SQL read-only guard; if DuckDB reports a SQL error, auto-retry up to 2 times with error feedback. |
| Missing server `GEMINI_API_KEY` or `429` quota | Open BYOK modal gracefully; auto-KPIs, charts, Data Explorer, and schema profiler continue working 100% locally. |
| Formula-injection cell values (`=CMD(...)`) in CSV export | Prefix leading `'` before CSV quoting so Excel/Sheets cannot execute formulas. |

## 6. Acceptance Criteria

- All 3 demo datasets load in-browser and render accurate Auto-KPIs and initial charts with zero backend upload.
- Raw dataset rows never leave the browser; only schema metadata + ≤5 samples/col go to `/api/ai/plan`, and ≤20 aggregated rows go to `/api/ai/insight`.
- SQL guard passes all destructive/injection tests and auto-enforces `LIMIT 500`.
- Unit tests (`vitest`), typecheck (`tsc --noEmit`), lint (`eslint`), production build (`next build`), and E2E tests (`playwright test`) all pass with zero errors.

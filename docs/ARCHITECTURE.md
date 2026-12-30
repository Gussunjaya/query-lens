# System Architecture — QueryLens

## 1. High-Level Architecture

```mermaid
flowchart LR
    subgraph Browser["Browser (Client-Side — Privacy Boundary)"]
        UI["Next.js React UI + Zustand Store"]
        Clean["Auto-Clean & Schema Profiler"]
        Worker["DuckDB-Wasm Web Worker\n(/duckdb/*.wasm, *.worker.js)"]
        Charts["Recharts + ChartErrorBoundary"]
        Byok["BYOK Key\n(sessionStorage only)"]
    end

    subgraph Server["Next.js App Router API (Stateless)"]
        MW["Middleware\n(Nonce CSP Headers)"]
        Plan["POST /api/ai/plan\n(Same-Origin · 50KB · Zod · RateLimit)"]
        Insight["POST /api/ai/insight\n(Same-Origin · 50KB · Zod · RateLimit)"]
        Guard["SQL Read-Only Guard"]
        RL["Upstash Redis Rate Limit\n(Dev In-Memory Fallback)"]
    end

    Gemini["Gemini 2.5 Flash\n(Structured JSON Output)"]

    UI -->|"CSV / XLSX File"| Clean
    Clean -->|"Cleaned table: active_dataset"| Worker
    UI -->|"Schema + <=5 samples/col\n(+ optional x-gemini-api-key)"| Plan
    Byok -.->|"HTTPS header only"| Plan
    Byok -.->|"HTTPS header only"| Insight
    Plan --> RL
    Plan --> Gemini
    Plan --> Guard
    Plan -->|"Safe SQL + ChartConfig"| UI
    UI -->|"Client SQL Guard check"| Worker
    Worker -->|"Aggregated rows (<=500)"| Charts
    UI -->|"Top <=20 aggregated rows"| Insight
    Insight --> RL
    Insight --> Gemini
    Insight -->|"2-3 sentence insight"| UI
```

**Privacy Boundary Guarantee:** Raw uploaded CSV/XLSX files never touch the Next.js server or Gemini. All rows live strictly inside the browser's DuckDB-Wasm Web Worker memory.

## 2. Self-Hosted DuckDB-Wasm Strategy

To enforce a strict Content-Security-Policy (`connect-src 'self'`, `script-src 'self' 'wasm-unsafe-eval'`, `worker-src 'self' blob:`), QueryLens **never** uses `getJsDelivrBundles()`.

- `scripts/copy-duckdb-assets.mjs` copies `duckdb-mvp.wasm`, `duckdb-browser-mvp.worker.js`, `duckdb-eh.wasm`, and `duckdb-browser-eh.worker.js` from `node_modules/@duckdb/duckdb-wasm/dist/` into `public/duckdb/`.
- Runs automatically on `postinstall`, `predev`, and `prebuild`.
- `public/duckdb/` is gitignored so binary artifacts never bloat Git history.
- `duckdb-client.ts` selects the bundle via `duckdb.selectBundle(MANUAL_BUNDLES)` using same-origin `/duckdb/...` URLs and lazy-loads `@duckdb/duckdb-wasm` only when a user ingests a dataset.
- `.xlsx` parsing dynamically imports `xlsx` (SheetJS) only when an `.xlsx` file is uploaded, keeping initial bundle size lean.

## 3. Client Session Entities (`Zustand`)

- **`DatasetSession`:** `id`, `fileName`, `fileSizeBytes`, `rowCount`, `columnCount`, `cleaningSummary` (`renamedColumns`, `coercedNumericColumns`, `parsedDateColumns`, `nullCellsDetected`), `columns: ColumnSchema[]`, `tableName` (`'active_dataset'`).
- **`ColumnSchema`:** `originalName`, `sqlName`, `inferredType` (`'number' | 'date' | 'category' | 'text'`), `nullCount`, `uniqueCount`, `min`, `max`, `sampleValues: string[]` (max 5).
- **`DashboardCard`:** `id`, `source` (`'auto_kpi' | 'auto_chart' | 'pinned_ai'`), `title`, `chartType` (`'kpi' | 'bar' | 'line' | 'area' | 'pie' | 'table'`), `sql`, `xKey`, `yKeys`, `rows`, `insight`, `order`.
- **`ChatMessage`:** `id`, `role` (`'user' | 'assistant'`), `content`, `status` (`'planning' | 'executing' | 'retrying' | 'done' | 'error'`), `resultCard?`, `sql?`, `errorMessage?`, `timestamp`.

Switching datasets invokes `resetForNewDataset()` so chat history, suggestions, and pinned cards reset cleanly.

## 4. Serverless API Contracts

### `POST /api/ai/plan`
- Optional header: `x-gemini-api-key` (BYOK — bypasses demo IP rate limit, never logged).
- Request (Zod-validated, max 50 KB):
  - `mode`: `'suggest' | 'query'`
  - `schema`: `ColumnSchema[]` (max 100 columns, max 5 samples/col)
  - `rowCount`: positive integer
  - `locale`: `'id' | 'en'`
  - `question?`: string (max 300 chars)
  - `previousError?`: string (for auto-retry)
  - `failedSql?`: string (for auto-retry)
  - `history?`: max 6 prior turns (`{ role, content }`)
- Response (`mode: 'suggest'`): `{ suggestions: string[] }`
- Response (`mode: 'query'`): `{ isOutOfScope: boolean, refusalMessage?: string, sql?: string, chartType?: ChartType, title?: string, xKey?: string, yKeys?: string[], rationale?: string }`

### `POST /api/ai/insight`
- Optional header: `x-gemini-api-key`.
- Request (Zod-validated, max 50 KB):
  - `question`: string (max 300 chars)
  - `sql`: string
  - `rows`: `Record<string, unknown>[]` (max 20 rows)
  - `locale`: `'id' | 'en'`
- Response: `{ insight: string }`

## 5. SQL Read-Only Guardrail (`src/features/ai-analyst/sql-guard.ts`)

Executed both server-side (after Gemini generates SQL) and client-side (before DuckDB execution):
1. Strip single-quoted string literals and double-quoted identifiers when scanning tokens so valid text values like `'drop-off'` do not trigger false positives.
2. Reject empty SQL, block comments (`/*`), and multi-statement semicolons (`;`) outside strings.
3. Require statement to start with `SELECT` or `WITH`.
4. Reject forbidden keywords: `DROP`, `DELETE`, `INSERT`, `UPDATE`, `ALTER`, `CREATE`, `ATTACH`, `DETACH`, `COPY`, `EXPORT`, `IMPORT`, `PRAGMA`, `CALL`, `LOAD`, `INSTALL`, `REPLACE`, `TRUNCATE`, `MERGE`, `GRANT`, `REVOKE`, `SET`, `RESET`, `EXECUTE`, `PREPARE`, `VACUUM`, `CHECKPOINT`, `read_csv`, `read_csv_auto`, `read_parquet`, `read_json`, `read_json_auto`, `read_text`, `read_blob`, `glob`, `httpfs`, `duckdb_settings`, `duckdb_secrets`, `duckdb_databases`, `getenv`, `current_setting`.
5. Ensure every `FROM` / `JOIN` relation (excluding CTE names declared in `WITH`) resolves strictly to `active_dataset`.
6. Auto-append `LIMIT 500` when no top-level `LIMIT` is present; clamp `LIMIT N > 500` down to `500`.

## 6. Defense-in-Depth Security Hardening

- **HTTP Security Headers (`next.config.ts`):** `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy: camera=(), microphone=(), geolocation=()` on `/:path*`; strict CSP on `/api/:path*`.
- **Nonce CSP Middleware (`src/middleware.ts`):** Generates a per-request base64 nonce (`crypto.randomUUID()`), forwards `x-nonce` on request headers so Next.js nonces internal RSC scripts, and emits a single non-conflicting `Content-Security-Policy` header on HTML routes (`script-src 'self' 'nonce-…' 'wasm-unsafe-eval'`, `worker-src 'self' blob:`, `connect-src 'self'`, `object-src 'none'`, `frame-ancestors 'none'`). `'unsafe-eval'` is added only in development.
- **Same-Origin Check:** Verifies `Origin` (or `Referer`) matches the request host (or `ALLOWED_ORIGIN`) on `/api/ai/*`.
- **Upstream Timeout & Error Sanitization:** 20s timeout on Gemini requests; client receives sanitized generic error codes (`RATE_LIMITED`, `API_KEY_MISSING`, `UPSTREAM_ERROR`, `VALIDATION_ERROR`, `FORBIDDEN_ORIGIN`, `PAYLOAD_TOO_LARGE`) with zero stack traces or secret names.
- **Anti-Prompt Injection:** Separates `systemInstruction` from `<untrusted_data>` XML blocks and enforces Structured JSON Output + Zod validation.
- **Anti-XSS & CSV Formula Sanitization:** Zero `dangerouslySetInnerHTML`, `eval`, or `new Function`. Exported CSV cells starting with `=`, `+`, `-`, `@`, `\t`, or `\r` are prefixed with `'`.

## 7. Rate Limiting & BYOK Flow

- Default demo mode enforces **15 AI queries / 24h per client IP** via `@upstash/ratelimit` (`fixedWindow(15, '1 d')`) backed by `@upstash/redis`.
- When Upstash env vars are absent in local dev, an in-memory fixed-window limiter activates automatically with a single dev-only console notice.
- When a user supplies `x-gemini-api-key` from `sessionStorage`, the demo IP limiter is bypassed and the key is passed directly to `new GoogleGenAI({ apiKey })` in memory without ever being persisted or logged.

## 8. Error Boundaries & Resilience

- Every chart card on both the Dashboard Canvas and inside AI chat messages is wrapped in `<ChartErrorBoundary>` so a single malformed chart never crashes the workspace.
- AI SQL planning performs up to 2 silent auto-retries when DuckDB returns a SQL syntax/column error, feeding `previousError` and `failedSql` back to `/api/ai/plan`.

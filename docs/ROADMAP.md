# Implementation Roadmap — QueryLens

Incremental, self-planned implementation breakdown. Each **Part** is verified locally and committed atomically with a Conventional Commit message.

## Progress Checklist

- [x] **Part 0 — Git Initialization & Foundational Docs**
  - Scope: `git init -b main`, `.gitignore`, `AGENTS.md`, `docs/PRD.md`, `docs/DESIGN.md`, `docs/ARCHITECTURE.md`, `docs/ROADMAP.md`, `README.md`.
  - Verify: confirm all 6 docs exist, `.gitignore` excludes `.env*`, `node_modules/`, `.next/`, `public/duckdb/`.
  - Commit: `docs: initialize QueryLens documentation and incremental roadmap`

- [x] **Part 1 — Next.js Scaffolding, Security Headers, Theme, i18n & UI Primitives**
  - Scope: `package.json`, `scripts/copy-duckdb-assets.mjs`, TS/ESLint/Vitest/Playwright configs, `src/lib/brand.ts`, `src/lib/security.ts`, `next.config.ts`, `src/middleware.ts`, `src/lib/utils.ts`, bilingual `src/lib/i18n/`, `src/lib/store.ts`, `globals.css`, `layout.tsx`, `opengraph-image.tsx`, `src/components/ui/*`.
  - Verify: `npm run typecheck`, `npm run lint`, `npm run build`.
  - Commit: `chore: scaffold Next.js TypeScript app with security headers, Tailwind, and i18n`

- [x] **Part 2 — Demo Datasets, Auto-Clean Profiler & DuckDB-Wasm Engine**
  - Scope: 3 realistic demo CSVs (`cafe-retail-id.csv`, `ecommerce-global.csv`, `bali-tourism-ops.csv`), `src/features/dataset-engine/` (`types.ts`, `demos.ts`, `csv-parser.ts`, `auto-clean.ts`, `normalize.ts`, `duckdb-client.ts`, `auto-dashboard.ts`), unit tests.
  - Verify: `npm test`, `npm run typecheck`, `npm run lint`.
  - Commit: `feat: implement DuckDB-Wasm engine, auto-clean profiler, and 3 demo datasets`

- [x] **Part 3 — SQL Read-Only Guardrail, Rate Limiting & Gemini AI Serverless Routes**
  - Scope: `sql-guard.ts`, `schemas.ts`, `api-security.ts`, `ratelimit.ts`, `gemini.ts`, `POST /api/ai/plan`, `POST /api/ai/insight`, unit tests.
  - Verify: `npm test`, `npm run typecheck`, `npm run lint`, `npm run build`.
  - Commit: `feat: add SQL read-only guard, Upstash rate limiter, and Gemini AI API routes`

- [x] **Part 4 — Landing Dataset Picker, Topbar & Schema Inspector**
  - Scope: `DatasetLanding.tsx`, `DataQualityBadge.tsx`, `SchemaInspectorModal.tsx`, `Topbar.tsx`, `WorkspaceShell.tsx`, `src/app/page.tsx`.
  - Verify: `npm run typecheck`, `npm run lint`, `npm run build`.
  - Commit: `feat: build dataset picker landing page, topbar, and schema inspector`

- [x] **Part 5 — Dashboard Canvas, Interactive Recharts & Data Explorer**
  - Scope: `ChartErrorBoundary.tsx`, `ChartRenderer.tsx`, `SqlInspectModal.tsx`, `DashboardCardItem.tsx`, `DashboardCanvas.tsx`, `DataExplorer.tsx`.
  - Verify: `npm run typecheck`, `npm run lint`, `npm run build`.
  - Commit: `feat: implement dashboard canvas, Recharts charts, and data explorer`

- [x] **Part 6 — Split-Screen AI Analyst Drawer, Auto-Retry & BYOK Modal**
  - Scope: `byok-storage.ts`, `useAiAnalyst.ts`, `AiAnalystPanel.tsx`, `ByokModal.tsx`, full dataset-switch reset integration.
  - Verify: `npm run typecheck`, `npm run lint`, `npm run build`.
  - Commit: `feat: add split-screen AI Analyst drawer, auto-retry loop, and BYOK modal`

- [x] **Part 7 — Executive Print-to-PDF Report & Responsive / Accessibility Polish**
  - Scope: `PrintReportHeader.tsx`, `@media print` refinement in `globals.css`, mobile stacked tabs, `web-design-guidelines` accessibility audit.
  - Verify: `npm run typecheck`, `npm run lint`, `npm run build`.
  - Commit: `feat: add executive print-to-PDF report layout and responsive polish`

- [ ] **Part 8 — Playwright E2E Suite, Security Verification & Final DoD Sign-Off**
  - Scope: `tests/e2e/querylens.spec.ts` covering headers/CSP, all 3 demo datasets, Data Explorer, mocked AI flow + real DuckDB execution, Pin to Dashboard, BYOK `429` modal, ID/EN & Light/Dark toggles, Print-to-PDF layout; security grep audit; final doc sync.
  - Verify: `npm run typecheck`, `npm run lint`, `npm test`, `npm run build`, `npx playwright test`.
  - Commit: `test: add Playwright E2E suite and finalize verification`

'use client';

import * as React from 'react';
import { motion, useReducedMotion } from 'motion/react';
import {
  AlertCircle,
  ArrowUpRight,
  KeyRound,
  Loader2,
  Moon,
  ShieldCheck,
  Sun,
  Upload,
} from 'lucide-react';
import { BrandLogo } from '@/components/BrandLogo';
import { LocaleToggle } from '@/components/LocaleToggle';
import { Button } from '@/components/ui/button';
import { DEMO_DATASETS } from '@/features/dataset-engine/demos';
import type { DemoDatasetId } from '@/features/dataset-engine/types';
import { BRAND } from '@/lib/brand';
import { getTranslations, type Locale } from '@/lib/i18n';
import { useQueryLensStore, type ThemeMode } from '@/lib/store';
import { cn } from '@/lib/utils';

export interface DatasetLandingProps {
  locale: Locale;
  theme: ThemeMode;
  hasByokKey: boolean;
  isLoading: boolean;
  loadingStage: 'parse' | 'duckdb' | 'charts' | null;
  errorMessage: string | null;
  onSelectFile: (file: File) => void;
  onSelectDemo: (id: DemoDatasetId) => void;
  onToggleLocale: (locale: Locale) => void;
  onToggleTheme: () => void;
  onOpenByok: () => void;
}

export function DatasetLanding({
  locale,
  theme,
  hasByokKey,
  isLoading,
  loadingStage,
  errorMessage,
  onSelectFile,
  onSelectDemo,
  onToggleLocale,
  onToggleTheme,
  onOpenByok,
}: DatasetLandingProps) {
  const t = getTranslations(locale);
  const setIsDraggingFile = useQueryLensStore((s) => s.setIsDraggingFile);
  const prefersReduced = useReducedMotion();
  const fileInputRef = React.useRef<HTMLInputElement | null>(null);
  const [isDragging, setIsDragging] = React.useState(false);

  const updateDragging = (next: boolean) => {
    setIsDragging(next);
    setIsDraggingFile(next);
  };

  const stageText =
    loadingStage === 'parse'
      ? t.landing.loadingStepParse
      : loadingStage === 'duckdb'
        ? t.landing.loadingStepDuckDb
        : loadingStage === 'charts'
          ? t.landing.loadingStepCharts
          : t.landing.loadingDataset;

  const handleFiles = (files: FileList | null) => {
    const file = files?.[0];
    if (!file || isLoading) return;
    onSelectFile(file);
  };

  return (
    <div className="flex min-h-dvh flex-col bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      <header className="sticky top-0 z-20 flex h-14 items-center justify-between border-b border-[var(--border-default)] bg-[var(--bg-surface)] px-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-2.5">
          <BrandLogo size={26} />
          <span className="text-[15px] font-semibold tracking-[-0.02em]" translate="no">
            {BRAND.name}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant={hasByokKey ? 'secondary' : 'outline'}
            size="sm"
            onClick={onOpenByok}
          >
            <KeyRound className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">
              {hasByokKey ? t.topbar.apiKeyActive : t.topbar.apiKey}
            </span>
          </Button>

          <LocaleToggle locale={locale} onChange={onToggleLocale} />

          <Button
            variant="outline"
            size="icon"
            onClick={onToggleTheme}
            aria-label={theme === 'dark' ? t.common.switchThemeLight : t.common.switchThemeDark}
            className="h-8 w-8"
          >
            {theme === 'dark' ? (
              <Sun className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Moon className="h-4 w-4" aria-hidden="true" />
            )}
          </Button>
        </div>
      </header>

      <main
        id="main-content"
        className="mx-auto flex w-full max-w-6xl flex-1 flex-col justify-center px-4 py-10 pb-24 sm:px-6 lg:px-8 lg:py-14"
      >
        <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12 lg:gap-12">
          {/* Left column: direct headline + tactile intake workbench */}
          <section className="lg:col-span-7">
            <h1 className="max-w-[18ch] text-3xl font-semibold tracking-[-0.03em] text-balance sm:text-[46px] sm:leading-[1.06]">
              {t.landing.headline}
            </h1>

            <p className="mt-4 max-w-[56ch] text-[15px] leading-relaxed text-[var(--text-secondary)]">
              {t.landing.subheadline}
            </p>

            <div className="mt-7">
              <input
                ref={fileInputRef}
                type="file"
                accept=".csv,.xlsx,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
                className="sr-only"
                aria-label={t.landing.chooseFile}
                onChange={(event) => {
                  handleFiles(event.target.files);
                  event.target.value = '';
                }}
              />

              <div
                onDragEnter={(event) => {
                  event.preventDefault();
                  updateDragging(true);
                }}
                onDragOver={(event) => {
                  event.preventDefault();
                  updateDragging(true);
                }}
                onDragLeave={(event) => {
                  event.preventDefault();
                  updateDragging(false);
                }}
                onDrop={(event) => {
                  event.preventDefault();
                  updateDragging(false);
                  handleFiles(event.dataTransfer.files);
                }}
                className={cn(
                  'overflow-hidden rounded-xl border bg-[var(--bg-surface)] transition-[border-color,background-color] duration-150',
                  isDragging
                    ? 'border-[var(--accent)] bg-[var(--accent-soft)]'
                    : 'border-[var(--border-default)] hover:border-[var(--border-strong)]',
                )}
              >
                <div className="flex flex-col items-start gap-4 p-6 sm:flex-row sm:items-center sm:justify-between sm:p-7">
                  {isLoading ? (
                    <div
                      className="flex w-full items-center gap-3 py-2"
                      role="status"
                      aria-live="polite"
                    >
                      <Loader2
                        className="h-5 w-5 shrink-0 animate-spin text-[var(--accent)]"
                        aria-hidden="true"
                      />
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-[var(--text-primary)]">
                          {t.landing.loadingDataset}
                        </p>
                        <p className="text-xs text-[var(--text-secondary)]">{stageText}</p>
                      </div>
                    </div>
                  ) : (
                    <>
                      <div className="flex items-start gap-4">
                        <motion.div
                          animate={
                            prefersReduced
                              ? undefined
                              : isDragging
                                ? { y: -4, scale: 1.06 }
                                : { y: 0, scale: 1 }
                          }
                          transition={{ type: 'spring', stiffness: 420, damping: 24 }}
                          className={cn(
                            'flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-[var(--border-default)] bg-[var(--bg-subtle)] text-[var(--text-primary)]',
                            isDragging && 'border-[var(--accent)] text-[var(--accent)]',
                          )}
                        >
                          <Upload className="h-4.5 w-4.5" aria-hidden="true" />
                        </motion.div>
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-[var(--text-primary)]">
                            {t.landing.dropzoneTitle}
                          </p>
                          <p className="mt-1 max-w-sm text-xs leading-relaxed text-[var(--text-secondary)]">
                            {t.landing.dropzoneSubtitle}
                          </p>
                        </div>
                      </div>

                      <Button
                        variant="primary"
                        className="shrink-0"
                        onClick={() => fileInputRef.current?.click()}
                      >
                        <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{t.landing.chooseFile}</span>
                      </Button>
                    </>
                  )}
                </div>

                {/* Spec & privacy ledger strip */}
                <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-t border-[var(--border-default)] bg-[var(--bg-subtle)] px-6 py-2.5 text-[11px] text-[var(--text-secondary)] sm:px-7">
                  <span className="inline-flex items-center gap-1.5 font-medium text-[var(--accent-text)]">
                    <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-[var(--accent)]" aria-hidden="true" />
                    <span>{t.landing.privacyBadge}</span>
                  </span>
                  <span className="font-mono-tabular text-[var(--text-muted)]">
                    .csv / .xlsx · ≤ 25 MB · ≤ 150k {t.common.rows}
                  </span>
                </div>
              </div>

              {errorMessage ? (
                <div
                  role="alert"
                  aria-live="polite"
                  className="mt-3 flex items-center gap-2 rounded-lg border border-[var(--danger)]/30 bg-[var(--danger-soft)] px-4 py-2.5 text-xs text-[var(--danger)]"
                >
                  <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{errorMessage}</span>
                </div>
              ) : null}
            </div>
          </section>

          {/* Right column: hairline-divided sample dataset ledger */}
          <aside className="lg:col-span-5" aria-labelledby="sample-datasets-heading">
            <div className="overflow-hidden rounded-xl border border-[var(--border-default)] bg-[var(--bg-surface)]">
              <div className="flex items-center justify-between border-b border-[var(--border-default)] bg-[var(--bg-subtle)] px-4 py-2.5">
                <h2
                  id="sample-datasets-heading"
                  className="text-xs font-semibold text-[var(--text-primary)]"
                >
                  {t.landing.sampleHeading}
                </h2>
                <span className="font-mono-tabular text-[11px] text-[var(--text-muted)]">
                  {DEMO_DATASETS.length} datasets
                </span>
              </div>

              <div className="divide-y divide-[var(--border-default)]">
                {DEMO_DATASETS.map((demo) => (
                  <button
                    key={demo.id}
                    type="button"
                    disabled={isLoading}
                    onClick={() => onSelectDemo(demo.id)}
                    className="group flex w-full cursor-pointer items-start justify-between gap-3 px-4 py-4 text-left transition-[background-color] duration-150 hover:bg-[var(--bg-subtle)]/70 focus-visible:bg-[var(--bg-subtle)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--accent)] disabled:pointer-events-none disabled:opacity-55"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-semibold text-[var(--text-primary)]">
                          {demo.title[locale]}
                        </span>
                        <span className="font-mono-tabular rounded bg-[var(--bg-subtle)] px-1.5 py-0.5 text-[10px] font-medium text-[var(--text-secondary)]">
                          {demo.domainTag[locale]}
                        </span>
                      </div>
                      <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-[var(--text-secondary)]">
                        {demo.subtitle[locale]}
                      </p>
                      <div className="mt-2 font-mono-tabular text-[11px] text-[var(--text-muted)]">
                        {demo.rowEstimate} {t.common.rows} · {demo.colCount} {t.common.columns}
                      </div>
                    </div>

                    <ArrowUpRight
                      className="mt-0.5 h-4 w-4 shrink-0 text-[var(--text-muted)] transition-[color,transform] duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[var(--accent)]"
                      aria-hidden="true"
                    />
                  </button>
                ))}
              </div>
            </div>

            <dl className="mt-4 divide-y divide-[var(--border-default)] rounded-xl border border-[var(--border-default)] bg-[var(--bg-surface)] text-xs">
              <div className="flex items-center justify-between gap-4 px-4 py-2.5">
                <dt className="text-[var(--text-secondary)]">
                  {locale === 'id' ? 'Mesin kueri lokal' : 'Local SQL engine'}
                </dt>
                <dd className="font-mono-tabular font-medium text-[var(--text-primary)]" translate="no">
                  DuckDB-Wasm Worker
                </dd>
              </div>
              <div className="flex items-center justify-between gap-4 px-4 py-2.5">
                <dt className="text-[var(--text-secondary)]">
                  {locale === 'id' ? 'Dikirim ke AI' : 'Sent to AI planner'}
                </dt>
                <dd className="font-mono-tabular font-medium text-[var(--accent-text)]">
                  {locale === 'id' ? 'Skema saja · 0 baris mentah' : 'Schema only · 0 raw rows'}
                </dd>
              </div>
            </dl>
          </aside>
        </div>
      </main>
    </div>
  );
}

'use client';

import * as React from 'react';
import {
  AlertCircle,
  ArrowRight,
  Coffee,
  Globe2,
  KeyRound,
  Loader2,
  Moon,
  Palmtree,
  ShieldCheck,
  Sun,
  Upload,
} from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { LocaleToggle } from '@/components/LocaleToggle';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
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

const DEMO_ICONS: Record<DemoDatasetId, React.ComponentType<{ className?: string }>> = {
  'cafe-retail-id': Coffee,
  'ecommerce-global': Globe2,
  'bali-tourism-ops': Palmtree,
};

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
      <header className="sticky top-0 z-20 flex h-14 items-center justify-between border-b border-[var(--border-default)] bg-[var(--bg-surface)]/95 px-4 backdrop-blur-sm sm:px-6">
        <div className="flex items-center gap-2.5">
          <div
            className="flex h-7 w-7 items-center justify-center rounded-md bg-[var(--accent)] text-xs font-bold text-white"
            aria-hidden="true"
          >
            Q
          </div>
          <span className="text-sm font-semibold tracking-tight" translate="no">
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
        className="bg-dot-grid mx-auto flex w-full max-w-5xl flex-1 flex-col justify-center px-4 py-12 sm:px-6 sm:py-16"
      >
        <div className="max-w-2xl">
          <div className="inline-flex items-center gap-2 rounded-full border border-[var(--accent)]/25 bg-[var(--accent-soft)] px-3 py-1 text-xs font-medium text-[var(--accent-text)]">
            <ShieldCheck className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>{t.landing.privacyBadge}</span>
          </div>

          <h1 className="mt-5 text-3xl font-semibold tracking-tight text-balance sm:text-5xl sm:leading-[1.08]">
            {t.landing.headline}
          </h1>

          <p className="mt-4 max-w-[60ch] text-base leading-relaxed text-[var(--text-secondary)]">
            {t.landing.subheadline}
          </p>
        </div>

        <div className="mt-8">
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
              'flex flex-col items-center justify-center rounded-xl border border-dashed bg-[var(--bg-surface)] px-6 py-10 text-center transition-[border-color,background-color,box-shadow] duration-150 sm:py-12',
              isDragging
                ? 'border-[var(--accent)] bg-[var(--accent-soft)] shadow-md'
                : 'border-[var(--border-strong)] hover:border-[var(--accent)]/60',
            )}
          >
            {isLoading ? (
              <div className="flex flex-col items-center gap-3" role="status" aria-live="polite">
                <Loader2 className="h-7 w-7 animate-spin text-[var(--accent)]" aria-hidden="true" />
                <p className="text-sm font-medium text-[var(--text-primary)]">
                  {t.landing.loadingDataset}
                </p>
                <p className="text-xs text-[var(--text-secondary)]">{stageText}</p>
              </div>
            ) : (
              <>
                <motion.div
                  animate={
                    prefersReduced
                      ? undefined
                      : isDragging
                        ? { y: -5, scale: 1.08 }
                        : { y: 0, scale: 1 }
                  }
                  transition={{ type: 'spring', stiffness: 420, damping: 24 }}
                  className={cn(
                    'flex h-11 w-11 items-center justify-center rounded-lg border border-[var(--border-default)] bg-[var(--bg-subtle)] text-[var(--text-primary)] transition-[color,border-color] duration-150',
                    isDragging && 'border-[var(--accent)] text-[var(--accent)]',
                  )}
                >
                  <Upload className="h-5 w-5" aria-hidden="true" />
                </motion.div>
                <p className="mt-4 text-base font-medium text-[var(--text-primary)]">
                  {t.landing.dropzoneTitle}
                </p>
                <p className="mt-1 max-w-md text-sm text-[var(--text-secondary)]">
                  {t.landing.dropzoneSubtitle}
                </p>
                <Button
                  variant="primary"
                  className="mt-5"
                  onClick={() => fileInputRef.current?.click()}
                >
                  <Upload className="h-4 w-4" aria-hidden="true" />
                  <span>{t.landing.chooseFile}</span>
                </Button>
                <p className="mt-3 text-xs text-[var(--text-muted)]">{t.landing.limitsNote}</p>
              </>
            )}
          </div>

          {errorMessage ? (
            <div
              role="alert"
              aria-live="polite"
              className="mt-3 flex items-center gap-2 rounded-lg border border-[var(--danger)]/30 bg-[var(--danger-soft)] px-4 py-2.5 text-sm text-[var(--danger)]"
            >
              <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{errorMessage}</span>
            </div>
          ) : null}
        </div>

        <section className="mt-10" aria-labelledby="sample-datasets-heading">
          <div className="flex items-center justify-between gap-4">
            <h2
              id="sample-datasets-heading"
              className="text-sm font-semibold text-[var(--text-primary)]"
            >
              {t.landing.sampleHeading}
            </h2>
          </div>

          <div className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-3">
            {DEMO_DATASETS.map((demo) => {
              const Icon = DEMO_ICONS[demo.id];
              return (
                <button
                  key={demo.id}
                  type="button"
                  disabled={isLoading}
                  onClick={() => onSelectDemo(demo.id)}
                  className="group cursor-pointer text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--bg-canvas)] rounded-lg disabled:pointer-events-none disabled:opacity-60"
                >
                  <Card className="flex h-full flex-col justify-between p-4 transition-[border-color,background-color] duration-150 group-hover:border-[var(--accent)] group-hover:bg-[var(--bg-surface)]">
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex h-8 w-8 items-center justify-center rounded-md border border-[var(--border-default)] bg-[var(--bg-subtle)] text-[var(--accent)]">
                          <Icon className="h-4 w-4" aria-hidden="true" />
                        </div>
                        <Badge variant="outline" className="font-mono-tabular">
                          {demo.domainTag[locale]}
                        </Badge>
                      </div>

                      <h3 className="mt-3 text-sm font-semibold text-[var(--text-primary)]">
                        {demo.title[locale]}
                      </h3>
                      <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
                        {demo.subtitle[locale]}
                      </p>
                    </div>

                    <div className="mt-4 flex items-center justify-between border-t border-[var(--border-default)] pt-3 text-xs">
                      <span className="font-mono-tabular text-[var(--text-muted)]">
                        {demo.rowEstimate} {t.common.rows} · {demo.colCount} {t.common.columns}
                      </span>
                      <span className="inline-flex items-center gap-1 font-medium text-[var(--accent)]">
                        {t.landing.sampleAction}
                        <ArrowRight
                          className="h-3.5 w-3.5 transition-transform duration-150 group-hover:translate-x-0.5"
                          aria-hidden="true"
                        />
                      </span>
                    </div>
                  </Card>
                </button>
              );
            })}
          </div>
        </section>
      </main>
    </div>
  );
}

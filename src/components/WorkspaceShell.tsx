'use client';

import * as React from 'react';
import { AnimatePresence, motion, MotionConfig } from 'motion/react';
import { LayoutDashboard, Sparkles, Table2 } from 'lucide-react';
import { DataDuckPet } from '@/components/DataDuckPet';
import { ToastHost } from '@/components/ToastHost';
import { Topbar } from '@/components/Topbar';
import { Tabs } from '@/components/ui/tabs';
import { AiAnalystPanel } from '@/features/ai-analyst/AiAnalystPanel';
import { readByokKey } from '@/features/ai-analyst/byok-storage';
import { ByokModal } from '@/features/ai-analyst/ByokModal';
import { DashboardCanvas } from '@/features/dashboard-canvas/DashboardCanvas';
import { DataExplorer } from '@/features/dashboard-canvas/DataExplorer';
import { buildAutoDashboardSpecs } from '@/features/dataset-engine/auto-dashboard';
import { DatasetValidationError } from '@/features/dataset-engine/auto-clean';
import { DatasetLanding } from '@/features/dataset-engine/components/DatasetLanding';
import { SchemaInspectorModal } from '@/features/dataset-engine/components/SchemaInspectorModal';
import {
  ingestDemoDataset,
  ingestFile,
  runQuery,
} from '@/features/dataset-engine/duckdb-client';
import type {
  DashboardCard,
  DatasetSession,
  DemoDatasetId,
} from '@/features/dataset-engine/types';
import { PrintReportHeader } from '@/features/pdf-report/PrintReportHeader';
import { getTranslations, type Locale } from '@/lib/i18n';
import { useQueryLensStore, type MobilePane, type WorkspaceTab } from '@/lib/store';

function applyThemeToDocument(theme: 'light' | 'dark'): void {
  const root = document.documentElement;
  if (theme === 'dark') {
    root.classList.add('dark');
    root.style.colorScheme = 'dark';
  } else {
    root.classList.remove('dark');
    root.style.colorScheme = 'light';
  }
  try {
    window.localStorage.setItem('querylens_theme', theme);
  } catch {
    // ignore storage failures
  }
}

export function WorkspaceShell() {
  const session = useQueryLensStore((s) => s.session);
  const cards = useQueryLensStore((s) => s.cards);
  const locale = useQueryLensStore((s) => s.locale);
  const theme = useQueryLensStore((s) => s.theme);
  const activeTab = useQueryLensStore((s) => s.activeTab);
  const mobilePane = useQueryLensStore((s) => s.mobilePane);
  const isAiPanelOpen = useQueryLensStore((s) => s.isAiPanelOpen);
  const schemaModalOpen = useQueryLensStore((s) => s.schemaModalOpen);
  const byokModalOpen = useQueryLensStore((s) => s.byokModalOpen);
  const byokReason = useQueryLensStore((s) => s.byokReason);
  const hasByokKey = useQueryLensStore((s) => s.hasByokKey);

  const setSession = useQueryLensStore((s) => s.setSession);
  const setCards = useQueryLensStore((s) => s.setCards);
  const unpinCard = useQueryLensStore((s) => s.unpinCard);
  const setLocale = useQueryLensStore((s) => s.setLocale);
  const setTheme = useQueryLensStore((s) => s.setTheme);
  const setActiveTab = useQueryLensStore((s) => s.setActiveTab);
  const setMobilePane = useQueryLensStore((s) => s.setMobilePane);
  const setAiPanelOpen = useQueryLensStore((s) => s.setAiPanelOpen);
  const setSchemaModalOpen = useQueryLensStore((s) => s.setSchemaModalOpen);
  const openByokModal = useQueryLensStore((s) => s.openByokModal);
  const closeByokModal = useQueryLensStore((s) => s.closeByokModal);
  const setHasByokKey = useQueryLensStore((s) => s.setHasByokKey);
  const setIsLoadingDataset = useQueryLensStore((s) => s.setIsLoadingDataset);
  const triggerPetEvent = useQueryLensStore((s) => s.triggerPetEvent);
  const resetForNewDataset = useQueryLensStore((s) => s.resetForNewDataset);

  const [isLoading, setIsLoading] = React.useState(false);
  const [loadingStage, setLoadingStage] = React.useState<'parse' | 'duckdb' | 'charts' | null>(null);
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);

  const t = getTranslations(locale);

  React.useEffect(() => {
    const initialTheme = document.documentElement.classList.contains('dark') ? 'dark' : 'light';
    setTheme(initialTheme);
    setHasByokKey(Boolean(readByokKey()));
  }, [setTheme, setHasByokKey]);

  const handleToggleTheme = () => {
    const next = theme === 'dark' ? 'light' : 'dark';
    setTheme(next);
    applyThemeToDocument(next);
  };

  const handleToggleLocale = (nextLocale: Locale) => {
    setLocale(nextLocale);
    document.documentElement.lang = nextLocale;

    // Re-translate Auto-KPI & Auto-Chart titles instantly without re-querying DuckDB
    if (session && cards.length > 0) {
      const specs = buildAutoDashboardSpecs(
        session.columns,
        session.currencyHint,
        nextLocale,
      );
      const titleById = new Map(specs.map((spec) => [spec.id, spec.title]));
      setCards(
        cards.map((card) => {
          const updatedTitle = titleById.get(card.id);
          return updatedTitle ? { ...card, title: updatedTitle } : card;
        }),
      );
    }
  };

  const computeInitialCards = async (newSession: DatasetSession, activeLocale: Locale) => {
    const specs = buildAutoDashboardSpecs(
      newSession.columns,
      newSession.currencyHint,
      activeLocale,
    );
    const settled = await Promise.all(
      specs.map(async (spec): Promise<DashboardCard | null> => {
        try {
          const result = await runQuery(spec.sql);
          return {
            id: spec.id,
            source: spec.source,
            title: spec.title,
            chartType: spec.chartType,
            sql: spec.sql,
            xKey: spec.xKey,
            yKeys: spec.yKeys,
            rows: result.rows,
            currencyHint: spec.currencyHint,
            isPercentage: spec.isPercentage,
            isRating: spec.isRating,
            order: spec.order,
          };
        } catch {
          return null;
        }
      }),
    );
    return settled.filter((item): item is DashboardCard => item !== null);
  };

  const mapValidationError = (err: unknown): string => {
    if (err instanceof DatasetValidationError) {
      switch (err.code) {
        case 'INVALID_TYPE':
          return t.landing.errorInvalidType;
        case 'TOO_LARGE':
          return t.landing.errorTooLarge;
        case 'TOO_MANY_ROWS':
          return t.landing.errorTooManyRows;
        case 'TOO_MANY_COLUMNS':
          return t.landing.errorTooManyCols;
        case 'EMPTY_FILE':
          return t.landing.errorEmptyFile;
      }
    }
    return t.landing.errorLoadFailed;
  };

  const handleSelectFile = async (file: File) => {
    setErrorMessage(null);
    setIsLoading(true);
    setIsLoadingDataset(true);
    setLoadingStage('parse');
    try {
      const nextSession = await ingestFile(file, (stage) => setLoadingStage(stage));
      setLoadingStage('charts');
      const initialCards = await computeInitialCards(nextSession, locale);
      setSession(nextSession, initialCards);
      triggerPetEvent('happy', t.pet.moodReady);
    } catch (err) {
      setErrorMessage(mapValidationError(err));
      triggerPetEvent('oops', t.landing.errorLoadFailed);
    } finally {
      setIsLoading(false);
      setIsLoadingDataset(false);
      setLoadingStage(null);
    }
  };

  const handleSelectDemo = async (demoId: DemoDatasetId) => {
    setErrorMessage(null);
    setIsLoading(true);
    setIsLoadingDataset(true);
    setLoadingStage('parse');
    try {
      const nextSession = await ingestDemoDataset(demoId, (stage) => setLoadingStage(stage));
      setLoadingStage('charts');
      const initialCards = await computeInitialCards(nextSession, locale);
      setSession(nextSession, initialCards);
      triggerPetEvent('happy', t.pet.moodReady);
    } catch (err) {
      setErrorMessage(mapValidationError(err));
      triggerPetEvent('oops', t.landing.errorLoadFailed);
    } finally {
      setIsLoading(false);
      setIsLoadingDataset(false);
      setLoadingStage(null);
    }
  };

  const pinnedCount = cards.filter((c) => c.source === 'pinned_ai').length;

  const desktopTabs = [
    {
      value: 'dashboard' as WorkspaceTab,
      label: t.tabs.dashboard,
      icon: <LayoutDashboard className="h-3.5 w-3.5" />,
      badge: pinnedCount > 0 ? pinnedCount : undefined,
    },
    {
      value: 'explorer' as WorkspaceTab,
      label: t.tabs.explorer,
      icon: <Table2 className="h-3.5 w-3.5" />,
    },
  ];

  const mobileTabs = [
    {
      value: 'dashboard' as MobilePane,
      label: t.tabs.dashboard,
      icon: <LayoutDashboard className="h-3.5 w-3.5" />,
    },
    {
      value: 'explorer' as MobilePane,
      label: t.tabs.explorer,
      icon: <Table2 className="h-3.5 w-3.5" />,
    },
    {
      value: 'ai' as MobilePane,
      label: t.tabs.aiAnalyst,
      icon: <Sparkles className="h-3.5 w-3.5" />,
    },
  ];

  return (
    <MotionConfig reducedMotion="user">
      <AnimatePresence mode="wait">
        {!session ? (
          <motion.div
            key="view-landing"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.2 }}
          >
            <DatasetLanding
              locale={locale}
              theme={theme}
              hasByokKey={hasByokKey}
              isLoading={isLoading}
              loadingStage={loadingStage}
              errorMessage={errorMessage}
              onSelectFile={(file) => void handleSelectFile(file)}
              onSelectDemo={(id) => void handleSelectDemo(id)}
              onToggleLocale={handleToggleLocale}
              onToggleTheme={handleToggleTheme}
              onOpenByok={() => openByokModal('manual')}
            />
          </motion.div>
        ) : (
          <motion.div
            key={`view-workspace-${session.id}`}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            className="flex min-h-dvh flex-col bg-[var(--bg-canvas)] lg:h-dvh lg:overflow-hidden"
          >
            <Topbar
              session={session}
              locale={locale}
              theme={theme}
              hasByokKey={hasByokKey}
              isAiPanelOpen={isAiPanelOpen}
              onOpenSchema={() => setSchemaModalOpen(true)}
              onSwitchDataset={resetForNewDataset}
              onPrintPdf={() => window.print()}
              onOpenByok={() => openByokModal('manual')}
              onToggleLocale={handleToggleLocale}
              onToggleTheme={handleToggleTheme}
              onToggleAiPanel={() => setAiPanelOpen(!isAiPanelOpen)}
            />

            {/* Mobile stacked tabs */}
            <div className="no-print border-b border-[var(--border-default)] bg-[var(--bg-surface)] px-3 py-2 lg:hidden">
              <Tabs
                value={mobilePane}
                onChange={(pane) => {
                  setMobilePane(pane);
                  if (pane === 'dashboard' || pane === 'explorer') {
                    setActiveTab(pane);
                  }
                }}
                options={mobileTabs}
                ariaLabel="Workspace views"
                className="w-full justify-between"
              />
            </div>

            <div className="flex min-h-0 flex-1 flex-col lg:flex-row">
              {/* Left main workspace (~65% when AI panel open) */}
              <main
                id="main-content"
                className={`print-full-width min-w-0 flex-1 overflow-y-auto p-4 pb-20 sm:p-5 sm:pb-20 ${
                  mobilePane === 'ai' ? 'hidden lg:block print:block' : 'block'
                }`}
              >
                <PrintReportHeader session={session} locale={locale} />

                <div className="no-print mb-4 hidden lg:block">
                  <Tabs
                    value={activeTab}
                    onChange={(tab) => {
                      setActiveTab(tab);
                      setMobilePane(tab);
                    }}
                    options={desktopTabs}
                    ariaLabel="Workspace tabs"
                  />
                </div>

                {activeTab === 'dashboard' ? (
                  <DashboardCanvas cards={cards} locale={locale} onUnpinCard={unpinCard} />
                ) : (
                  <>
                    <div className="no-print">
                      <DataExplorer session={session} locale={locale} />
                    </div>
                    <div className="print-only hidden">
                      <DashboardCanvas cards={cards} locale={locale} onUnpinCard={unpinCard} />
                    </div>
                  </>
                )}
              </main>

              {/* Right AI Analyst drawer (~35% collapsible on desktop, full pane on mobile tab) */}
              <div
                className={`no-print min-h-0 border-t border-[var(--border-default)] lg:border-t-0 lg:border-l ${
                  mobilePane === 'ai' ? 'flex flex-1 flex-col' : 'hidden'
                } ${
                  isAiPanelOpen ? 'lg:flex lg:w-[380px] lg:shrink-0 xl:w-[440px] lg:flex-col' : 'lg:hidden'
                }`}
              >
                <AiAnalystPanel session={session} locale={locale} />
              </div>
            </div>

            <SchemaInspectorModal
              open={schemaModalOpen}
              onClose={() => setSchemaModalOpen(false)}
              session={session}
              locale={locale}
            />
          </motion.div>
        )}
      </AnimatePresence>

      <ByokModal
        open={byokModalOpen}
        reason={byokReason}
        locale={locale}
        hasByokKey={hasByokKey}
        onClose={closeByokModal}
        onKeyChanged={setHasByokKey}
      />

      <DataDuckPet />
      <ToastHost />
    </MotionConfig>
  );
}

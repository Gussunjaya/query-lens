'use client';

import * as React from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { Code2, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';
import type { DashboardCard } from '@/features/dataset-engine/types';
import { getTranslations, type Locale } from '@/lib/i18n';
import { useQueryLensStore } from '@/lib/store';
import { AnimatedMetric } from './AnimatedMetric';
import { DashboardCardItem } from './DashboardCardItem';
import { SqlInspectModal } from './SqlInspectModal';

export interface DashboardCanvasProps {
  cards: DashboardCard[];
  locale: Locale;
  onUnpinCard: (cardId: string) => void;
}

const gridContainerVariants = {
  hidden: { opacity: 1 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.045,
    },
  },
};

const cardItemVariants = {
  hidden: { opacity: 0, y: 10 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.26, ease: [0.22, 1, 0.36, 1] as const },
  },
};

export function DashboardCanvas({ cards, locale, onUnpinCard }: DashboardCanvasProps) {
  const t = getTranslations(locale);
  const showToast = useQueryLensStore((s) => s.showToast);
  const sessionId = useQueryLensStore((s) => s.session?.id ?? 'default');
  const prefersReduced = useReducedMotion();
  const [inspectCard, setInspectCard] = React.useState<DashboardCard | null>(null);

  const sorted = React.useMemo(() => [...cards].sort((a, b) => a.order - b.order), [cards]);
  const kpiCards = sorted.filter((c) => c.source === 'auto_kpi');
  const autoCharts = sorted.filter((c) => c.source === 'auto_chart');
  const pinnedCards = sorted.filter((c) => c.source === 'pinned_ai');

  const handleUnpin = (cardId: string) => {
    onUnpinCard(cardId);
    showToast(t.toast.cardUnpinned, 'info');
  };

  return (
    <div className="space-y-6">
      {kpiCards.length > 0 ? (
        <section aria-labelledby="kpi-section-heading" className="print-avoid-break">
          <h2
            id="kpi-section-heading"
            className="mb-2 text-xs font-semibold text-[var(--text-secondary)]"
          >
            {t.dashboard.kpiSection}
          </h2>

          {/* Unified institutional Connected Metric Rail (single hairline enclosure) */}
          <motion.div
            key={`kpi-${sessionId}`}
            variants={prefersReduced ? undefined : gridContainerVariants}
            initial={prefersReduced ? false : 'hidden'}
            animate="visible"
            className="print-kpi-grid grid grid-cols-2 divide-y divide-[var(--border-default)] overflow-hidden rounded-xl border border-[var(--border-default)] bg-[var(--bg-surface)] xl:grid-cols-4 xl:divide-x xl:divide-y-0"
          >
            {kpiCards.map((card, idx) => {
              const firstRow = card.rows[0] ?? {};
              const valKey = Object.keys(firstRow).includes(card.yKeys[0] ?? '')
                ? (card.yKeys[0] as string)
                : (Object.keys(firstRow)[0] ?? 'value');
              const rawVal = firstRow[valKey];
              const numVal = typeof rawVal === 'number' ? rawVal : Number(rawVal);

              return (
                <motion.div
                  key={card.id}
                  variants={prefersReduced ? undefined : cardItemVariants}
                  className={`group flex flex-col justify-between p-4 transition-[background-color] duration-150 hover:bg-[var(--bg-subtle)]/55 ${
                    idx % 2 === 1 ? 'border-l border-[var(--border-default)] xl:border-l-0' : ''
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <span
                      className="truncate text-xs font-medium text-[var(--text-secondary)]"
                      title={card.title}
                    >
                      {card.title}
                    </span>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => setInspectCard(card)}
                      aria-label={t.dashboard.inspectSql}
                      title={t.dashboard.inspectSql}
                      className="no-print -mt-1 -mr-1.5 h-6 w-6 opacity-50 transition-opacity duration-150 group-hover:opacity-100 focus-visible:opacity-100"
                    >
                      <Code2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </Button>
                  </div>
                  <div className="mt-2 font-mono-tabular text-[22px] font-semibold tracking-[-0.02em] text-[var(--text-primary)] sm:text-[26px]">
                    {rawVal !== null &&
                    rawVal !== undefined &&
                    rawVal !== '' &&
                    Number.isFinite(numVal) ? (
                      <AnimatedMetric
                        value={numVal}
                        locale={locale}
                        currencyHint={card.currencyHint}
                        isPercentage={card.isPercentage}
                        isRating={card.isRating}
                      />
                    ) : (
                      '—'
                    )}
                  </div>
                </motion.div>
              );
            })}
          </motion.div>
        </section>
      ) : null}

      {autoCharts.length > 0 ? (
        <section aria-labelledby="overview-charts-heading">
          <h2
            id="overview-charts-heading"
            className="mb-2 text-xs font-semibold text-[var(--text-secondary)]"
          >
            {t.dashboard.overviewCharts}
          </h2>
          <motion.div
            key={`charts-${sessionId}`}
            variants={prefersReduced ? undefined : gridContainerVariants}
            initial={prefersReduced ? false : 'hidden'}
            animate="visible"
            className="print-chart-grid grid grid-cols-1 gap-4 xl:grid-cols-2"
          >
            {autoCharts.map((card, idx) => (
              <motion.div
                key={card.id}
                variants={prefersReduced ? undefined : cardItemVariants}
                className={idx === 0 && autoCharts.length % 2 === 1 ? 'xl:col-span-2' : ''}
              >
                <DashboardCardItem
                  card={card}
                  locale={locale}
                  onInspect={setInspectCard}
                />
              </motion.div>
            ))}
          </motion.div>
        </section>
      ) : null}

      <section aria-labelledby="pinned-insights-heading" className="print-avoid-break">
        <div className="mb-2 flex items-center justify-between gap-2">
          <h2
            id="pinned-insights-heading"
            className="flex items-center gap-1.5 text-xs font-semibold text-[var(--text-secondary)]"
          >
            <Sparkles className="h-3.5 w-3.5 text-[var(--accent)]" aria-hidden="true" />
            <span>{t.dashboard.pinnedInsights}</span>
          </h2>
        </div>

        {pinnedCards.length === 0 ? (
          <div className="no-print rounded-xl border border-dashed border-[var(--border-default)] bg-[var(--bg-surface)] px-4 py-6 text-center text-xs text-[var(--text-muted)]">
            {t.dashboard.noPinnedHint}
          </div>
        ) : (
          <div className="print-chart-grid grid grid-cols-1 gap-4 xl:grid-cols-2">
            <AnimatePresence>
              {pinnedCards.map((card) => (
                <motion.div
                  key={card.id}
                  layout="position"
                  initial={prefersReduced ? false : { opacity: 0, scale: 0.96, y: 8 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={prefersReduced ? undefined : { opacity: 0, scale: 0.95 }}
                  transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                >
                  <DashboardCardItem
                    card={card}
                    locale={locale}
                    onInspect={setInspectCard}
                    onUnpin={handleUnpin}
                  />
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        )}
      </section>

      <SqlInspectModal
        card={inspectCard}
        locale={locale}
        onClose={() => setInspectCard(null)}
      />
    </div>
  );
}

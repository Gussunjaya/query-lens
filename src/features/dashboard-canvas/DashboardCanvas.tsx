'use client';

import * as React from 'react';
import { Sparkles } from 'lucide-react';
import type { DashboardCard } from '@/features/dataset-engine/types';
import { getTranslations, type Locale } from '@/lib/i18n';
import { DashboardCardItem } from './DashboardCardItem';
import { SqlInspectModal } from './SqlInspectModal';

export interface DashboardCanvasProps {
  cards: DashboardCard[];
  locale: Locale;
  onUnpinCard: (cardId: string) => void;
}

export function DashboardCanvas({ cards, locale, onUnpinCard }: DashboardCanvasProps) {
  const t = getTranslations(locale);
  const [inspectCard, setInspectCard] = React.useState<DashboardCard | null>(null);

  const sorted = React.useMemo(() => [...cards].sort((a, b) => a.order - b.order), [cards]);
  const kpiCards = sorted.filter((c) => c.source === 'auto_kpi');
  const autoCharts = sorted.filter((c) => c.source === 'auto_chart');
  const pinnedCards = sorted.filter((c) => c.source === 'pinned_ai');

  return (
    <div className="space-y-6">
      {kpiCards.length > 0 ? (
        <section aria-labelledby="kpi-section-heading">
          <h2
            id="kpi-section-heading"
            className="mb-2.5 text-xs font-semibold text-[var(--text-secondary)]"
          >
            {t.dashboard.kpiSection}
          </h2>
          <div className="print-kpi-grid grid grid-cols-2 gap-3 xl:grid-cols-4">
            {kpiCards.map((card) => (
              <DashboardCardItem
                key={card.id}
                card={card}
                locale={locale}
                onInspect={setInspectCard}
              />
            ))}
          </div>
        </section>
      ) : null}

      {autoCharts.length > 0 ? (
        <section aria-labelledby="overview-charts-heading">
          <h2
            id="overview-charts-heading"
            className="mb-2.5 text-xs font-semibold text-[var(--text-secondary)]"
          >
            {t.dashboard.overviewCharts}
          </h2>
          <div className="print-chart-grid grid grid-cols-1 gap-4 xl:grid-cols-2">
            {autoCharts.map((card, idx) => (
              <div
                key={card.id}
                className={idx === 0 && autoCharts.length % 2 === 1 ? 'xl:col-span-2' : ''}
              >
                <DashboardCardItem
                  card={card}
                  locale={locale}
                  onInspect={setInspectCard}
                />
              </div>
            ))}
          </div>
        </section>
      ) : null}

      <section aria-labelledby="pinned-insights-heading" className="print-avoid-break">
        <div className="mb-2.5 flex items-center justify-between gap-2">
          <h2
            id="pinned-insights-heading"
            className="flex items-center gap-1.5 text-xs font-semibold text-[var(--text-secondary)]"
          >
            <Sparkles className="h-3.5 w-3.5 text-[var(--accent)]" aria-hidden="true" />
            <span>{t.dashboard.pinnedInsights}</span>
          </h2>
        </div>

        {pinnedCards.length === 0 ? (
          <div className="no-print rounded-lg border border-dashed border-[var(--border-default)] bg-[var(--bg-surface)] px-4 py-6 text-center text-xs text-[var(--text-muted)]">
            {t.dashboard.noPinnedHint}
          </div>
        ) : (
          <div className="print-chart-grid grid grid-cols-1 gap-4 xl:grid-cols-2">
            {pinnedCards.map((card) => (
              <DashboardCardItem
                key={card.id}
                card={card}
                locale={locale}
                onInspect={setInspectCard}
                onUnpin={onUnpinCard}
              />
            ))}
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

'use client';

import * as React from 'react';
import { Check, Code2, Copy, Download, PinOff } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  exportRowsToSafeCsv,
  triggerCsvDownload,
} from '@/features/dataset-engine/csv-parser';
import type { DashboardCard } from '@/features/dataset-engine/types';
import { getTranslations, type Locale } from '@/lib/i18n';
import { useQueryLensStore } from '@/lib/store';
import { ChartErrorBoundary } from './ChartErrorBoundary';
import { ChartRenderer } from './ChartRenderer';

interface DashboardCardItemProps {
  card: DashboardCard;
  locale: Locale;
  onInspect: (card: DashboardCard) => void;
  onUnpin?: (cardId: string) => void;
}

export function DashboardCardItem({
  card,
  locale,
  onInspect,
  onUnpin,
}: DashboardCardItemProps) {
  const t = getTranslations(locale);
  const showToast = useQueryLensStore((s) => s.showToast);
  const triggerPetEvent = useQueryLensStore((s) => s.triggerPetEvent);
  const [copied, setCopied] = React.useState(false);

  const isKpi = card.chartType === 'kpi';
  const isPinned = card.source === 'pinned_ai';

  const handleCopySql = async () => {
    try {
      await navigator.clipboard.writeText(card.sql);
      setCopied(true);
      showToast(t.toast.sqlCopied, 'success');
      triggerPetEvent('happy', t.pet.moodCopied);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleDownloadCsv = () => {
    const csv = exportRowsToSafeCsv(card.rows);
    const slug = card.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    triggerCsvDownload(`${slug || 'chart-data'}.csv`, csv);
    showToast(t.toast.csvExported, 'success');
    triggerPetEvent('happy', t.pet.moodExported);
  };

  return (
    <Card className="print-avoid-break flex flex-col justify-between overflow-hidden transition-[border-color,box-shadow] duration-150 hover:border-[var(--border-strong)]">
      <CardHeader className="flex flex-row items-start justify-between gap-2 pb-1">
        <div className="min-w-0">
          <CardTitle className="truncate" title={card.title}>
            {card.title}
          </CardTitle>
          {!isKpi ? (
            <div className="mt-1">
              <Badge variant={isPinned ? 'accent' : 'default'}>
                {isPinned ? t.dashboard.badgePinned : t.dashboard.badgeAuto}
              </Badge>
            </div>
          ) : null}
        </div>

        <div className="no-print flex shrink-0 items-center gap-0.5">
          <Button
            variant="ghost"
            size="icon"
            className="h-7 w-7"
            onClick={() => onInspect(card)}
            aria-label={t.dashboard.inspectSql}
            title={t.dashboard.inspectSql}
          >
            <Code2 className="h-3.5 w-3.5" aria-hidden="true" />
          </Button>
          {!isKpi ? (
            <>
              <Button
                variant="ghost"
                size="icon"
                className="h-7 w-7"
                onClick={handleCopySql}
                aria-label={t.dashboard.copySql}
                title={t.dashboard.copySql}
              >
                {copied ? (
                  <Check className="h-3.5 w-3.5 text-[var(--accent)]" aria-hidden="true" />
                ) : (
                  <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                )}
              </Button>
              <Button
                variant="ghost"
                size="icon"
                className="h-7 w-7"
                onClick={handleDownloadCsv}
                aria-label={t.dashboard.downloadCsv}
                title={t.dashboard.downloadCsv}
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
              </Button>
            </>
          ) : null}
          {isPinned && onUnpin ? (
            <Button
              variant="ghost"
              size="icon"
              className="h-7 w-7 hover:text-[var(--danger)]"
              onClick={() => onUnpin(card.id)}
              aria-label={t.dashboard.unpin}
              title={t.dashboard.unpin}
            >
              <PinOff className="h-3.5 w-3.5" aria-hidden="true" />
            </Button>
          ) : null}
        </div>
      </CardHeader>

      <CardContent className="pt-1">
        <ChartErrorBoundary
          title={t.dashboard.chartErrorTitle}
          description={t.dashboard.chartErrorDesc}
          retryLabel={t.common.retry}
        >
          <ChartRenderer
            chartType={card.chartType}
            rows={card.rows}
            xKey={card.xKey}
            yKeys={card.yKeys}
            locale={locale}
            currencyHint={card.currencyHint}
            isPercentage={card.isPercentage}
            isRating={card.isRating}
            height={isKpi ? undefined : 235}
          />
        </ChartErrorBoundary>

        {card.insight ? (
          <p className="mt-3 rounded-md border border-[var(--border-default)] bg-[var(--bg-canvas)] px-3 py-2 text-xs leading-relaxed text-[var(--text-secondary)]">
            {card.insight}
          </p>
        ) : null}
      </CardContent>
    </Card>
  );
}

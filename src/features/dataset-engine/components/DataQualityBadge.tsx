'use client';

import { Database, ShieldCheck } from 'lucide-react';
import type { DatasetSession } from '@/features/dataset-engine/types';
import { getTranslations, type Locale } from '@/lib/i18n';
import { getIntlLocale } from '@/lib/utils';

interface DataQualityBadgeProps {
  session: DatasetSession;
  locale: Locale;
  onClick: () => void;
}

export function DataQualityBadge({ session, locale, onClick }: DataQualityBadgeProps) {
  const t = getTranslations(locale);
  const intl = getIntlLocale(locale);
  const cleanedCount =
    session.cleaningSummary.coercedNumericColumns.length +
    session.cleaningSummary.parsedDateColumns.length;

  return (
    <button
      type="button"
      onClick={onClick}
      className="no-print inline-flex cursor-pointer items-center gap-2 rounded-full border border-[var(--border-default)] bg-[var(--bg-subtle)] px-2.5 py-1 text-xs text-[var(--text-primary)] transition-[border-color,background-color] duration-150 hover:border-[var(--accent)] hover:bg-[var(--accent-soft)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
    >
      <Database className="h-3.5 w-3.5 text-[var(--accent)]" aria-hidden="true" />
      <span className="font-mono-tabular font-medium">
        {session.rowCount.toLocaleString(intl)} {t.common.rows}
      </span>
      <span className="hidden text-[var(--text-muted)] sm:inline" aria-hidden="true">
        |
      </span>
      <span className="hidden font-mono-tabular text-[var(--text-secondary)] sm:inline">
        {session.columnCount} {t.common.columns}
      </span>
      {cleanedCount > 0 ? (
        <span className="hidden items-center gap-1 rounded-full bg-[var(--accent-soft)] px-1.5 py-0.5 text-[10px] font-medium text-[var(--accent-text)] md:inline-flex">
          <ShieldCheck className="h-3 w-3" aria-hidden="true" />
          {cleanedCount} {t.topbar.cleaned}
        </span>
      ) : null}
    </button>
  );
}

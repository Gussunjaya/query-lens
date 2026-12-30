'use client';

import type { DatasetSession } from '@/features/dataset-engine/types';
import { BRAND } from '@/lib/brand';
import { getTranslations, type Locale } from '@/lib/i18n';
import { formatDateForLocale, getIntlLocale } from '@/lib/utils';

interface PrintReportHeaderProps {
  session: DatasetSession;
  locale: Locale;
}

export function PrintReportHeader({ session, locale }: PrintReportHeaderProps) {
  const t = getTranslations(locale);
  const intl = getIntlLocale(locale);
  const generatedDate = formatDateForLocale(new Date(), locale);

  return (
    <div className="print-only print-avoid-break mb-5 hidden border-b-2 border-[#0f172a] pb-4">
      <div className="flex items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="inline-flex h-6 w-6 items-center justify-center rounded bg-[#059669] text-xs font-bold text-white">
              Q
            </span>
            <span className="text-sm font-bold tracking-tight text-[#0f172a]" translate="no">
              {BRAND.name}
            </span>
          </div>
          <h1 className="mt-2 text-2xl font-bold tracking-tight text-[#0f172a]">
            {t.print.reportTitle}
          </h1>
          <p className="mt-1 text-xs text-[#475569]">{t.print.privacyNote}</p>
        </div>

        <div className="space-y-1 text-right text-xs text-[#334155]">
          <div>
            <span className="font-semibold text-[#0f172a]">{t.print.datasetLabel}:</span>{' '}
            <span translate="no">{session.fileName}</span>
          </div>
          <div>
            <span className="font-semibold text-[#0f172a]">{t.print.summaryLabel}:</span>{' '}
            <span className="font-mono-tabular">
              {session.rowCount.toLocaleString(intl)} {t.common.rows} · {session.columnCount}{' '}
              {t.common.columns}
            </span>
          </div>
          <div>
            <span className="font-semibold text-[#0f172a]">{t.print.generatedOn}:</span>{' '}
            <span>{generatedDate}</span>
          </div>
        </div>
      </div>
    </div>
  );
}

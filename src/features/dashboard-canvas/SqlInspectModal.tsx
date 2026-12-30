'use client';

import * as React from 'react';
import { Check, Copy, Download } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog } from '@/components/ui/dialog';
import {
  exportRowsToSafeCsv,
  triggerCsvDownload,
} from '@/features/dataset-engine/csv-parser';
import type { DashboardCard } from '@/features/dataset-engine/types';
import { getTranslations, type Locale } from '@/lib/i18n';
import { formatMetricValue } from '@/lib/utils';

interface SqlInspectModalProps {
  card: DashboardCard | null;
  locale: Locale;
  onClose: () => void;
}

export function SqlInspectModal({ card, locale, onClose }: SqlInspectModalProps) {
  const t = getTranslations(locale);
  const [copied, setCopied] = React.useState(false);

  if (!card) return null;

  const cols = card.rows.length > 0 ? Object.keys(card.rows[0] ?? {}) : [];
  const previewRows = card.rows.slice(0, 100);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(card.sql);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard API may be blocked in restricted contexts
    }
  };

  const handleDownload = () => {
    const csv = exportRowsToSafeCsv(card.rows, cols);
    const slug = card.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    triggerCsvDownload(`${slug || 'query-result'}.csv`, csv);
  };

  return (
    <Dialog
      open={Boolean(card)}
      onClose={onClose}
      title={card.title}
      description={t.sqlModal.title}
      closeLabel={t.common.close}
      maxWidthClass="max-w-4xl"
    >
      <div className="space-y-4">
        <div>
          <div className="mb-2 flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-[var(--text-secondary)]">
              {t.sqlModal.queryLabel}
            </span>
            <div className="flex items-center gap-1.5">
              <Button variant="outline" size="sm" onClick={handleCopy}>
                {copied ? (
                  <Check className="h-3.5 w-3.5 text-[var(--accent)]" aria-hidden="true" />
                ) : (
                  <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                <span>{copied ? t.common.copied : t.dashboard.copySql}</span>
              </Button>
              <Button variant="outline" size="sm" onClick={handleDownload}>
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{t.common.downloadCsv}</span>
              </Button>
            </div>
          </div>

          <pre
            className="font-mono-tabular overflow-x-auto rounded-lg border border-[var(--border-default)] bg-[var(--bg-canvas)] p-3 text-xs leading-relaxed text-[var(--text-primary)]"
            translate="no"
          >
            {card.sql}
          </pre>
        </div>

        <div>
          <div className="mb-2 flex items-center justify-between">
            <span className="text-xs font-medium text-[var(--text-secondary)]">
              {t.sqlModal.resultPreview}
            </span>
            <span className="text-[11px] text-[var(--text-muted)]">
              {t.sqlModal.showingRows} ({card.rows.length})
            </span>
          </div>

          {cols.length === 0 ? (
            <div className="rounded-lg border border-dashed border-[var(--border-default)] p-6 text-center text-xs text-[var(--text-muted)]">
              {t.dashboard.noData}
            </div>
          ) : (
            <div className="overflow-x-auto rounded-lg border border-[var(--border-default)]">
              <table className="w-full border-collapse text-left text-xs">
                <thead className="border-b border-[var(--border-default)] bg-[var(--bg-subtle)] text-[var(--text-secondary)]">
                  <tr>
                    {cols.map((col) => (
                      <th key={col} className="whitespace-nowrap px-3 py-2 font-medium" translate="no">
                        {col}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-default)] bg-[var(--bg-surface)]">
                  {previewRows.map((row, idx) => (
                    <tr key={idx} className="hover:bg-[var(--bg-canvas)]">
                      {cols.map((col) => {
                        const val = row[col];
                        const isNum = typeof val === 'number';
                        return (
                          <td
                            key={col}
                            className={`whitespace-nowrap px-3 py-1.5 ${
                              isNum ? 'font-mono-tabular text-right' : 'text-[var(--text-primary)]'
                            }`}
                          >
                            {isNum
                              ? formatMetricValue(val, locale, { currencyHint: card.currencyHint })
                              : val === null || val === undefined
                                ? '—'
                                : String(val)}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </Dialog>
  );
}

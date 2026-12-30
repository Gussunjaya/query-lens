'use client';

import { Sparkles, CheckCircle2, AlertCircle } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Dialog } from '@/components/ui/dialog';
import type { DatasetSession } from '@/features/dataset-engine/types';
import { getTranslations, type Locale } from '@/lib/i18n';

interface SchemaInspectorModalProps {
  open: boolean;
  onClose: () => void;
  session: DatasetSession;
  locale: Locale;
}

const TYPE_VARIANT = {
  number: 'accent',
  date: 'outline',
  category: 'default',
  text: 'default',
} as const;

export function SchemaInspectorModal({
  open,
  onClose,
  session,
  locale,
}: SchemaInspectorModalProps) {
  const t = getTranslations(locale);
  const { cleaningSummary } = session;

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={t.schema.title}
      description={t.schema.subtitle}
      closeLabel={t.common.close}
      maxWidthClass="max-w-5xl"
    >
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-lg border border-[var(--border-default)] bg-[var(--bg-canvas)] p-3">
          <div className="text-xs text-[var(--text-secondary)]">{t.schema.renamedCols}</div>
          <div className="mt-1 font-mono-tabular text-lg font-semibold">
            {cleaningSummary.renamedColumns}
          </div>
        </div>
        <div className="rounded-lg border border-[var(--border-default)] bg-[var(--bg-canvas)] p-3">
          <div className="text-xs text-[var(--text-secondary)]">{t.schema.coercedNumeric}</div>
          <div className="mt-1 font-mono-tabular text-lg font-semibold">
            {cleaningSummary.coercedNumericColumns.length}
          </div>
          {cleaningSummary.coercedNumericColumns.length > 0 ? (
            <div className="mt-1 truncate text-[11px] text-[var(--text-muted)]">
              {cleaningSummary.coercedNumericColumns.join(', ')}
            </div>
          ) : null}
        </div>
        <div className="rounded-lg border border-[var(--border-default)] bg-[var(--bg-canvas)] p-3">
          <div className="text-xs text-[var(--text-secondary)]">{t.schema.parsedDates}</div>
          <div className="mt-1 font-mono-tabular text-lg font-semibold">
            {cleaningSummary.parsedDateColumns.length}
          </div>
          {cleaningSummary.parsedDateColumns.length > 0 ? (
            <div className="mt-1 truncate text-[11px] text-[var(--text-muted)]">
              {cleaningSummary.parsedDateColumns.join(', ')}
            </div>
          ) : null}
        </div>
        <div className="rounded-lg border border-[var(--border-default)] bg-[var(--bg-canvas)] p-3">
          <div className="flex items-center gap-1.5 text-xs text-[var(--text-secondary)]">
            {cleaningSummary.nullCellsDetected > 0 ? (
              <AlertCircle className="h-3.5 w-3.5 text-[var(--warning)]" aria-hidden="true" />
            ) : (
              <CheckCircle2 className="h-3.5 w-3.5 text-[var(--accent)]" aria-hidden="true" />
            )}
            <span>{t.schema.nullCells}</span>
          </div>
          <div className="mt-1 font-mono-tabular text-lg font-semibold">
            {cleaningSummary.nullCellsDetected.toLocaleString(locale === 'id' ? 'id-ID' : 'en-US')}
          </div>
        </div>
      </div>

      <div className="mt-4 overflow-x-auto rounded-lg border border-[var(--border-default)]">
        <table className="w-full min-w-[720px] border-collapse text-left text-xs">
          <thead className="border-b border-[var(--border-default)] bg-[var(--bg-subtle)] text-[var(--text-secondary)]">
            <tr>
              <th className="px-3 py-2.5 font-medium">{t.schema.colOriginal}</th>
              <th className="px-3 py-2.5 font-medium">{t.schema.colSql}</th>
              <th className="px-3 py-2.5 font-medium">{t.schema.colType}</th>
              <th className="px-3 py-2.5 text-right font-medium">{t.schema.colNulls}</th>
              <th className="px-3 py-2.5 text-right font-medium">{t.schema.colUnique}</th>
              <th className="px-3 py-2.5 font-medium">{t.schema.colRange}</th>
              <th className="px-3 py-2.5 font-medium">{t.schema.colSamples}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border-default)] bg-[var(--bg-surface)]">
            {session.columns.map((col) => (
              <tr key={col.sqlName} className="hover:bg-[var(--bg-canvas)]">
                <td className="max-w-[160px] truncate px-3 py-2 font-medium text-[var(--text-primary)]">
                  {col.originalName}
                </td>
                <td className="px-3 py-2">
                  <code className="font-mono-tabular rounded bg-[var(--bg-subtle)] px-1.5 py-0.5 text-[11px] text-[var(--text-primary)]" translate="no">
                    {col.sqlName}
                  </code>
                </td>
                <td className="px-3 py-2">
                  <Badge variant={TYPE_VARIANT[col.inferredType]}>{col.inferredType}</Badge>
                </td>
                <td className="font-mono-tabular px-3 py-2 text-right text-[var(--text-secondary)]">
                  {col.nullCount}
                </td>
                <td className="font-mono-tabular px-3 py-2 text-right text-[var(--text-secondary)]">
                  {col.uniqueCount}
                </td>
                <td className="font-mono-tabular max-w-[160px] truncate px-3 py-2 text-[var(--text-secondary)]">
                  {col.min !== null || col.max !== null
                    ? `${col.min ?? '—'} → ${col.max ?? '—'}`
                    : '—'}
                </td>
                <td className="max-w-[210px] truncate px-3 py-2 text-[var(--text-muted)]">
                  {col.sampleValues.length > 0 ? col.sampleValues.join(', ') : t.schema.none}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="mt-3 flex items-center gap-2 text-xs text-[var(--text-muted)]">
        <Sparkles className="h-3.5 w-3.5 shrink-0 text-[var(--accent)]" aria-hidden="true" />
        <span>
          Table alias: <code className="font-mono-tabular font-medium text-[var(--text-secondary)]" translate="no">{session.tableName}</code>
        </span>
      </div>
    </Dialog>
  );
}

'use client';

import * as React from 'react';
import { ArrowDown, ArrowUp, ArrowUpDown, ChevronLeft, ChevronRight, Search } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { queryExplorerRows } from '@/features/dataset-engine/duckdb-client';
import type { CellValue, DatasetSession } from '@/features/dataset-engine/types';
import { getTranslations, type Locale } from '@/lib/i18n';
import { formatMetricValue, getIntlLocale } from '@/lib/utils';

const PAGE_SIZE = 25;

export interface DataExplorerProps {
  session: DatasetSession;
  locale: Locale;
}

export function DataExplorer({ session, locale }: DataExplorerProps) {
  const t = getTranslations(locale);
  const intl = getIntlLocale(locale);

  const [searchInput, setSearchInput] = React.useState('');
  const [debouncedSearch, setDebouncedSearch] = React.useState('');
  const [page, setPage] = React.useState(1);
  const [sortColumn, setSortColumn] = React.useState<string | null>(null);
  const [sortDir, setSortDir] = React.useState<'asc' | 'desc'>('asc');
  const [rows, setRows] = React.useState<Array<Record<string, CellValue>>>([]);
  const [totalMatches, setTotalMatches] = React.useState(session.rowCount);
  const [isLoading, setIsLoading] = React.useState(false);

  React.useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(searchInput);
      setPage(1);
    }, 220);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  React.useEffect(() => {
    let active = true;
    setIsLoading(true);
    queryExplorerRows({
      search: debouncedSearch,
      page,
      pageSize: PAGE_SIZE,
      sortColumn,
      sortDir,
    })
      .then((res) => {
        if (!active) return;
        setRows(res.rows);
        setTotalMatches(res.totalMatches);
      })
      .catch(() => {
        if (!active) return;
        setRows([]);
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [session.id, debouncedSearch, page, sortColumn, sortDir]);

  const totalPages = Math.max(1, Math.ceil(totalMatches / PAGE_SIZE));

  const handleSort = (sqlName: string) => {
    if (sortColumn === sqlName) {
      setSortDir((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortColumn(sqlName);
      setSortDir('asc');
    }
    setPage(1);
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative max-w-sm flex-1">
          <Search
            className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]"
            aria-hidden="true"
          />
          <Input
            value={searchInput}
            onChange={(event) => setSearchInput(event.target.value)}
            placeholder={t.explorer.searchPlaceholder}
            aria-label={t.common.search}
            className="pl-9"
          />
        </div>

        <div className="flex items-center gap-3 text-xs text-[var(--text-secondary)]">
          <span className="font-mono-tabular">
            {totalMatches.toLocaleString(intl)} {t.explorer.totalRows}
          </span>
        </div>
      </div>

      <div className="overflow-x-auto rounded-lg border border-[var(--border-default)] bg-[var(--bg-surface)]">
        <table className="w-full min-w-[700px] border-collapse text-left text-xs">
          <thead className="border-b border-[var(--border-default)] bg-[var(--bg-subtle)] text-[var(--text-secondary)]">
            <tr>
              {session.columns.map((col) => {
                const isSorted = sortColumn === col.sqlName;
                return (
                  <th key={col.sqlName} className="whitespace-nowrap px-3 py-2.5 font-medium">
                    <button
                      type="button"
                      onClick={() => handleSort(col.sqlName)}
                      aria-label={
                        isSorted && sortDir === 'asc' ? t.explorer.sortDesc : t.explorer.sortAsc
                      }
                      className="inline-flex cursor-pointer items-center gap-1 rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
                    >
                      <span>{col.originalName}</span>
                      {isSorted ? (
                        sortDir === 'asc' ? (
                          <ArrowUp className="h-3 w-3 text-[var(--accent)]" aria-hidden="true" />
                        ) : (
                          <ArrowDown className="h-3 w-3 text-[var(--accent)]" aria-hidden="true" />
                        )
                      ) : (
                        <ArrowUpDown className="h-3 w-3 opacity-45" aria-hidden="true" />
                      )}
                    </button>
                  </th>
                );
              })}
            </tr>
          </thead>

          <tbody className="divide-y divide-[var(--border-default)]">
            {isLoading ? (
              <tr>
                <td
                  colSpan={session.columns.length}
                  className="px-3 py-8 text-center text-[var(--text-muted)]"
                >
                  {t.explorer.loadingRows}
                </td>
              </tr>
            ) : rows.length === 0 ? (
              <tr>
                <td
                  colSpan={session.columns.length}
                  className="px-3 py-8 text-center text-[var(--text-muted)]"
                >
                  {t.explorer.noMatches}
                </td>
              </tr>
            ) : (
              rows.map((row, rowIdx) => (
                <tr key={rowIdx} className="hover:bg-[var(--bg-canvas)]">
                  {session.columns.map((col) => {
                    const val = row[col.sqlName];
                    const isNum = col.inferredType === 'number';
                    return (
                      <td
                        key={col.sqlName}
                        className={`max-w-[200px] truncate whitespace-nowrap px-3 py-2 ${
                          isNum ? 'font-mono-tabular text-right' : 'text-[var(--text-primary)]'
                        }`}
                      >
                        {val === null || val === undefined
                          ? '—'
                          : isNum
                            ? formatMetricValue(val, locale, {
                                currencyHint:
                                  /(revenue|sales|price|cogs|profit|adr|value|idr|usd)/i.test(
                                    col.sqlName,
                                  )
                                    ? session.currencyHint
                                    : null,
                                isPercentage: /(pct|percent|discount|rate)/i.test(col.sqlName),
                                isRating: /(rating|score|review)/i.test(col.sqlName),
                              })
                            : String(val)}
                      </td>
                    );
                  })}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <div className="flex items-center justify-between gap-2 text-xs text-[var(--text-secondary)]">
        <span className="font-mono-tabular">
          {t.common.page} {page} {t.common.of} {totalPages}
        </span>

        <div className="flex items-center gap-1.5">
          <Button
            variant="outline"
            size="sm"
            disabled={page <= 1 || isLoading}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
          >
            <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{t.common.previous}</span>
          </Button>
          <Button
            variant="outline"
            size="sm"
            disabled={page >= totalPages || isLoading}
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
          >
            <span>{t.common.next}</span>
            <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Button>
        </div>
      </div>
    </div>
  );
}

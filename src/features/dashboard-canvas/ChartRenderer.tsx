'use client';

import * as React from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { CellValue, ChartType } from '@/features/dataset-engine/types';
import { getTranslations, type Locale } from '@/lib/i18n';
import { formatCompactNumber, formatMetricValue, formatPeriodLabel } from '@/lib/utils';
import { AnimatedMetric } from './AnimatedMetric';

const CHART_COLORS = [
  'var(--chart-1)',
  'var(--chart-2)',
  'var(--chart-3)',
  'var(--chart-4)',
  'var(--chart-5)',
];

export interface ChartRendererProps {
  chartType: ChartType;
  rows: Array<Record<string, CellValue>>;
  xKey: string;
  yKeys: string[];
  locale: Locale;
  currencyHint?: 'IDR' | 'USD' | null;
  isPercentage?: boolean;
  isRating?: boolean;
  height?: number;
}

interface TooltipPayloadEntry {
  name?: string;
  value?: number | string;
  color?: string;
}

interface CustomTooltipProps {
  active?: boolean;
  label?: string;
  payload?: TooltipPayloadEntry[];
  locale: Locale;
  currencyHint?: 'IDR' | 'USD' | null;
  isPercentage?: boolean;
  isRating?: boolean;
}

function CustomTooltip({
  active,
  label,
  payload,
  locale,
  currencyHint,
  isPercentage,
  isRating,
}: CustomTooltipProps) {
  if (!active || !payload || payload.length === 0) return null;
  const formattedLabel = label ? formatPeriodLabel(label, locale, 'tooltip') : '';
  return (
    <div className="rounded-lg border border-[var(--border-default)] bg-[var(--bg-surface)] px-3 py-2 text-xs shadow-md">
      {formattedLabel ? (
        <div className="mb-1 font-medium text-[var(--text-primary)]">{formattedLabel}</div>
      ) : null}
      <div className="flex flex-col gap-1">
        {payload.map((entry, idx) => (
          <div key={`${entry.name ?? 'series'}-${idx}`} className="flex items-center justify-between gap-4">
            <span className="flex items-center gap-1.5 text-[var(--text-secondary)]">
              <span
                className="inline-block h-2 w-2 rounded-full"
                style={{ backgroundColor: entry.color ?? CHART_COLORS[idx % CHART_COLORS.length] }}
                aria-hidden="true"
              />
              <span>{entry.name}</span>
            </span>
            <span className="font-mono-tabular font-semibold text-[var(--text-primary)]">
              {formatMetricValue(entry.value, locale, { currencyHint, isPercentage, isRating })}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

function truncateLabel(value: unknown, maxLen = 14): string {
  const str = String(value ?? '');
  return str.length > maxLen ? `${str.slice(0, maxLen - 1)}…` : str;
}

function CompactDataTable({
  rows,
  locale,
  currencyHint,
}: {
  rows: Array<Record<string, CellValue>>;
  locale: Locale;
  currencyHint?: 'IDR' | 'USD' | null;
}) {
  const cols = rows.length > 0 ? Object.keys(rows[0] ?? {}) : [];
  const visibleRows = rows.slice(0, 12);

  return (
    <div className="overflow-x-auto rounded-md border border-[var(--border-default)]">
      <table className="w-full border-collapse text-left text-xs">
        <thead className="border-b border-[var(--border-default)] bg-[var(--bg-subtle)] text-[var(--text-secondary)]">
          <tr>
            {cols.map((col) => (
              <th key={col} className="whitespace-nowrap px-2.5 py-2 font-medium">
                {col}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-[var(--border-default)]">
          {visibleRows.map((row, rowIdx) => (
            <tr key={rowIdx} className="hover:bg-[var(--bg-canvas)]">
              {cols.map((col) => {
                const val = row[col];
                const isNum = typeof val === 'number';
                return (
                  <td
                    key={col}
                    className={`whitespace-nowrap px-2.5 py-1.5 ${
                      isNum ? 'font-mono-tabular text-right' : 'text-[var(--text-primary)]'
                    }`}
                  >
                    {isNum
                      ? formatMetricValue(val, locale, {
                          currencyHint: /(revenue|sales|price|cogs|profit|adr|value|amount|idr|usd)/i.test(
                            col,
                          )
                            ? currencyHint
                            : null,
                        })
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
  );
}

export function ChartRenderer({
  chartType,
  rows,
  xKey,
  yKeys,
  locale,
  currencyHint,
  isPercentage,
  isRating,
  height = 240,
}: ChartRendererProps) {
  const t = getTranslations(locale);

  const normalized = React.useMemo(() => {
    if (rows.length === 0) return { data: [], effectiveX: xKey, effectiveY: yKeys };
    const sampleKeys = Object.keys(rows[0] ?? {});
    const resolvedX = sampleKeys.includes(xKey) ? xKey : (sampleKeys[0] ?? '');
    const resolvedY = yKeys.filter((k) => sampleKeys.includes(k));
    const finalY =
      resolvedY.length > 0
        ? resolvedY
        : sampleKeys.filter(
            (k) => k !== resolvedX && typeof rows[0]?.[k] === 'number',
          );

    const data = rows.map((row) => {
      const next: Record<string, string | number | null> = {};
      for (const key of sampleKeys) {
        const val = row[key];
        if (finalY.includes(key)) {
          const num = typeof val === 'number' ? val : Number(val);
          next[key] = Number.isFinite(num) ? num : 0;
        } else {
          next[key] = val === null || val === undefined ? 'Unknown' : String(val);
        }
      }
      return next;
    });

    return { data, effectiveX: resolvedX, effectiveY: finalY };
  }, [rows, xKey, yKeys]);

  if (rows.length === 0) {
    return (
      <div className="flex h-28 items-center justify-center rounded-md border border-dashed border-[var(--border-default)] text-xs text-[var(--text-muted)]">
        {t.dashboard.noData}
      </div>
    );
  }

  if (chartType === 'kpi') {
    const firstRow = rows[0] ?? {};
    const key = Object.keys(firstRow).includes(yKeys[0] ?? '')
      ? (yKeys[0] as string)
      : (Object.keys(firstRow)[0] ?? 'value');
    const rawVal = firstRow[key];
    const numericVal = typeof rawVal === 'number' ? rawVal : Number(rawVal);
    return (
      <div className="pt-1">
        <div className="font-mono-tabular text-2xl font-semibold tracking-tight text-[var(--text-primary)] sm:text-[26px]">
          {rawVal !== null && rawVal !== undefined && rawVal !== '' && Number.isFinite(numericVal) ? (
            <AnimatedMetric
              value={numericVal}
              locale={locale}
              currencyHint={currencyHint}
              isPercentage={isPercentage}
              isRating={isRating}
            />
          ) : (
            formatMetricValue(rawVal, locale, { currencyHint, isPercentage, isRating })
          )}
        </div>
      </div>
    );
  }

  if (chartType === 'table' || normalized.effectiveY.length === 0) {
    return <CompactDataTable rows={rows} locale={locale} currencyHint={currencyHint} />;
  }

  const formatYAxis = (v: number) => {
    if (isPercentage) return `${v}%`;
    return formatCompactNumber(v, locale);
  };

  const formatXAxis = (v: unknown, maxLen = 12) => {
    const periodFormatted = formatPeriodLabel(v, locale, 'axis');
    if (periodFormatted !== String(v ?? '')) {
      return periodFormatted;
    }
    return truncateLabel(periodFormatted, maxLen);
  };

  if (chartType === 'pie') {
    const metricKey = normalized.effectiveY[0]!;
    const pieData = normalized.data.slice(0, 6).map((item) => ({
      name: String(item[normalized.effectiveX] ?? 'Unknown'),
      value: Math.max(0, Number(item[metricKey] ?? 0)),
    }));

    return (
      <div style={{ width: '100%', height }}>
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={pieData}
              dataKey="value"
              nameKey="name"
              cx="50%"
              cy="48%"
              innerRadius={52}
              outerRadius={80}
              paddingAngle={2}
              isAnimationActive={false}
            >
              {pieData.map((_, idx) => (
                <Cell key={idx} fill={CHART_COLORS[idx % CHART_COLORS.length]} />
              ))}
            </Pie>
            <Tooltip
              content={
                <CustomTooltip
                  locale={locale}
                  currencyHint={currencyHint}
                  isPercentage={isPercentage}
                  isRating={isRating}
                />
              }
            />
            <Legend
              wrapperStyle={{ fontSize: '11px', color: 'var(--text-secondary)' }}
              formatter={(value: string) => truncateLabel(value, 18)}
            />
          </PieChart>
        </ResponsiveContainer>
      </div>
    );
  }

  if (chartType === 'area') {
    return (
      <div style={{ width: '100%', height }}>
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={normalized.data} margin={{ top: 8, right: 16, left: 4, bottom: 8 }}>
            <CartesianGrid stroke="var(--border-default)" strokeDasharray="3 3" vertical={false} />
            <XAxis
              dataKey={normalized.effectiveX}
              tick={{ fill: 'var(--text-secondary)', fontSize: 11 }}
              axisLine={{ stroke: 'var(--border-default)' }}
              tickLine={false}
              tickMargin={8}
              minTickGap={20}
              interval="preserveStartEnd"
              tickFormatter={(v) => formatXAxis(v, 10)}
            />
            <YAxis
              tick={{ fill: 'var(--text-secondary)', fontSize: 11 }}
              axisLine={false}
              tickLine={false}
              tickMargin={6}
              width={68}
              tickFormatter={formatYAxis}
            />
            <Tooltip
              content={
                <CustomTooltip
                  locale={locale}
                  currencyHint={currencyHint}
                  isPercentage={isPercentage}
                  isRating={isRating}
                />
              }
            />
            {normalized.effectiveY.map((key, idx) => {
              const color = CHART_COLORS[idx % CHART_COLORS.length];
              return (
                <Area
                  key={key}
                  type="monotone"
                  dataKey={key}
                  stroke={color}
                  strokeWidth={2}
                  fill={color}
                  fillOpacity={0.14}
                  isAnimationActive={false}
                />
              );
            })}
          </AreaChart>
        </ResponsiveContainer>
      </div>
    );
  }

  if (chartType === 'line') {
    return (
      <div style={{ width: '100%', height }}>
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={normalized.data} margin={{ top: 8, right: 16, left: 4, bottom: 8 }}>
            <CartesianGrid stroke="var(--border-default)" strokeDasharray="3 3" vertical={false} />
            <XAxis
              dataKey={normalized.effectiveX}
              tick={{ fill: 'var(--text-secondary)', fontSize: 11 }}
              axisLine={{ stroke: 'var(--border-default)' }}
              tickLine={false}
              tickMargin={8}
              minTickGap={20}
              interval="preserveStartEnd"
              tickFormatter={(v) => formatXAxis(v, 10)}
            />
            <YAxis
              tick={{ fill: 'var(--text-secondary)', fontSize: 11 }}
              axisLine={false}
              tickLine={false}
              tickMargin={6}
              width={68}
              tickFormatter={formatYAxis}
            />
            <Tooltip
              content={
                <CustomTooltip
                  locale={locale}
                  currencyHint={currencyHint}
                  isPercentage={isPercentage}
                  isRating={isRating}
                />
              }
            />
            {normalized.effectiveY.map((key, idx) => (
              <Line
                key={key}
                type="monotone"
                dataKey={key}
                stroke={CHART_COLORS[idx % CHART_COLORS.length]}
                strokeWidth={2}
                dot={{ r: 3 }}
                activeDot={{ r: 5 }}
                isAnimationActive={false}
              />
            ))}
          </LineChart>
        </ResponsiveContainer>
      </div>
    );
  }

  return (
    <div style={{ width: '100%', height }}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={normalized.data} margin={{ top: 8, right: 16, left: 4, bottom: 8 }}>
          <CartesianGrid stroke="var(--border-default)" strokeDasharray="3 3" vertical={false} />
          <XAxis
            dataKey={normalized.effectiveX}
            tick={{ fill: 'var(--text-secondary)', fontSize: 11 }}
            axisLine={{ stroke: 'var(--border-default)' }}
            tickLine={false}
            tickMargin={8}
            minTickGap={12}
            tickFormatter={(v) => formatXAxis(v, 12)}
          />
          <YAxis
            tick={{ fill: 'var(--text-secondary)', fontSize: 11 }}
            axisLine={false}
            tickLine={false}
            tickMargin={6}
            width={68}
            tickFormatter={formatYAxis}
          />
          <Tooltip
            content={
              <CustomTooltip
                locale={locale}
                currencyHint={currencyHint}
                isPercentage={isPercentage}
                isRating={isRating}
              />
            }
          />
          {normalized.effectiveY.map((key, idx) => (
            <Bar
              key={key}
              dataKey={key}
              fill={CHART_COLORS[idx % CHART_COLORS.length]}
              radius={[4, 4, 0, 0]}
              maxBarSize={44}
              isAnimationActive={false}
            />
          ))}
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

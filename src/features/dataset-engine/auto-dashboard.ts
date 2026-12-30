import {
  DATASET_TABLE_NAME,
  type ColumnSchema,
  type DashboardCard,
} from './types';
import type { Locale } from '@/lib/i18n/types';

export interface AutoCardSpec {
  id: string;
  source: 'auto_kpi' | 'auto_chart';
  title: string;
  chartType: DashboardCard['chartType'];
  sql: string;
  xKey: string;
  yKeys: string[];
  currencyHint?: 'IDR' | 'USD' | null;
  isPercentage?: boolean;
  isRating?: boolean;
  order: number;
}

const PRIMARY_METRIC_RE = /(total_revenue|revenue|total_booking|booking_value|sales|amount|gmv|value|income|price)/i;
const SECONDARY_METRIC_RE = /(profit|cogs|adr|margin|discount|qty|units|nights|guests)/i;
const RATING_METRIC_RE = /(rating|score|review|nps|csat)/i;
const PERCENT_METRIC_RE = /(pct|percent|rate|ratio|discount)/i;
const CURRENCY_METRIC_RE = /(revenue|sales|price|cogs|profit|adr|booking_value|amount|cost|fee|gmv|idr|usd)/i;

function pickBestNumericColumn(
  numericCols: ColumnSchema[],
  regex: RegExp,
  exclude = new Set<string>(),
): ColumnSchema | undefined {
  return numericCols.find((col) => !exclude.has(col.sqlName) && regex.test(col.sqlName));
}

function pickBestCategoryColumn(
  categoryCols: ColumnSchema[],
  exclude = new Set<string>(),
): ColumnSchema | undefined {
  const candidates = categoryCols.filter(
    (col) => !exclude.has(col.sqlName) && col.uniqueCount >= 2 && col.uniqueCount <= 40,
  );
  // Prefer medium cardinality (3-12) for readable charts
  const ideal = candidates.find((col) => col.uniqueCount >= 3 && col.uniqueCount <= 12);
  return ideal ?? candidates[0];
}

export function buildAutoDashboardSpecs(
  schema: ColumnSchema[],
  currencyHint: 'IDR' | 'USD' | null,
  locale: Locale,
): AutoCardSpec[] {
  const numericCols = schema.filter((c) => c.inferredType === 'number');
  const dateCols = schema.filter((c) => c.inferredType === 'date');
  const categoryCols = schema.filter((c) => c.inferredType === 'category');

  const specs: AutoCardSpec[] = [];
  const usedNumeric = new Set<string>();
  const isId = locale === 'id';

  // KPI 1: Total Records
  specs.push({
    id: 'auto_kpi_rows',
    source: 'auto_kpi',
    title: isId ? 'Total Baris' : 'Total Records',
    chartType: 'kpi',
    sql: `SELECT COUNT(*) AS value FROM ${DATASET_TABLE_NAME}`,
    xKey: 'value',
    yKeys: ['value'],
    order: 1,
  });

  // KPI 2: Primary metric sum
  const primaryMetric =
    pickBestNumericColumn(numericCols, PRIMARY_METRIC_RE) ?? numericCols[0];
  if (primaryMetric) {
    usedNumeric.add(primaryMetric.sqlName);
    const isCurrency = CURRENCY_METRIC_RE.test(primaryMetric.sqlName);
    specs.push({
      id: `auto_kpi_${primaryMetric.sqlName}`,
      source: 'auto_kpi',
      title: isId ? `Total ${primaryMetric.originalName}` : `Total ${primaryMetric.originalName}`,
      chartType: 'kpi',
      sql: `SELECT COALESCE(ROUND(SUM("${primaryMetric.sqlName}"), 2), 0) AS value FROM ${DATASET_TABLE_NAME}`,
      xKey: 'value',
      yKeys: ['value'],
      currencyHint: isCurrency ? currencyHint : null,
      order: 2,
    });
  }

  // KPI 3: Secondary metric (profit / qty / avg ADR / etc.)
  const ratingMetric = pickBestNumericColumn(numericCols, RATING_METRIC_RE, usedNumeric);
  const secondaryMetric =
    pickBestNumericColumn(numericCols, SECONDARY_METRIC_RE, usedNumeric) ??
    numericCols.find((c) => !usedNumeric.has(c.sqlName) && c.sqlName !== ratingMetric?.sqlName);

  if (secondaryMetric) {
    usedNumeric.add(secondaryMetric.sqlName);
    const isPct = PERCENT_METRIC_RE.test(secondaryMetric.sqlName);
    const isAvgPreferred = /(adr|price|discount|pct|rate|ratio|score|rating)/i.test(
      secondaryMetric.sqlName,
    );
    const agg = isAvgPreferred ? 'AVG' : 'SUM';
    const isCurrency = !isPct && CURRENCY_METRIC_RE.test(secondaryMetric.sqlName);
    specs.push({
      id: `auto_kpi_${secondaryMetric.sqlName}`,
      source: 'auto_kpi',
      title: isAvgPreferred
        ? isId
          ? `Rata-rata ${secondaryMetric.originalName}`
          : `Avg ${secondaryMetric.originalName}`
        : `Total ${secondaryMetric.originalName}`,
      chartType: 'kpi',
      sql: `SELECT COALESCE(ROUND(${agg}("${secondaryMetric.sqlName}"), 2), 0) AS value FROM ${DATASET_TABLE_NAME}`,
      xKey: 'value',
      yKeys: ['value'],
      currencyHint: isCurrency ? currencyHint : null,
      isPercentage: isPct,
      order: 3,
    });
  }

  // KPI 4: Rating average or unique primary category count
  if (ratingMetric) {
    specs.push({
      id: `auto_kpi_${ratingMetric.sqlName}`,
      source: 'auto_kpi',
      title: isId
        ? `Rata-rata ${ratingMetric.originalName}`
        : `Avg ${ratingMetric.originalName}`,
      chartType: 'kpi',
      sql: `SELECT COALESCE(ROUND(AVG("${ratingMetric.sqlName}"), 2), 0) AS value FROM ${DATASET_TABLE_NAME}`,
      xKey: 'value',
      yKeys: ['value'],
      isRating: true,
      order: 4,
    });
  } else if (categoryCols[0]) {
    const cat = categoryCols[0];
    specs.push({
      id: `auto_kpi_unique_${cat.sqlName}`,
      source: 'auto_kpi',
      title: isId ? `${cat.originalName} Unik` : `Unique ${cat.originalName}`,
      chartType: 'kpi',
      sql: `SELECT COUNT(DISTINCT "${cat.sqlName}") AS value FROM ${DATASET_TABLE_NAME} WHERE "${cat.sqlName}" IS NOT NULL`,
      xKey: 'value',
      yKeys: ['value'],
      order: 4,
    });
  }

  const chartMetric = primaryMetric ?? numericCols[0];
  const chartMetricIsCurrency = chartMetric ? CURRENCY_METRIC_RE.test(chartMetric.sqlName) : false;

  // Chart 1: Monthly Trend (Area) if a date column exists
  if (dateCols[0]) {
    const dateCol = dateCols[0];
    const valueExpr = chartMetric
      ? `COALESCE(ROUND(SUM("${chartMetric.sqlName}"), 2), 0)`
      : 'COUNT(*)';
    const yLabel = chartMetric ? chartMetric.sqlName : 'record_count';
    specs.push({
      id: 'auto_chart_trend',
      source: 'auto_chart',
      title: chartMetric
        ? isId
          ? `Tren Bulanan ${chartMetric.originalName}`
          : `Monthly ${chartMetric.originalName} Trend`
        : isId
          ? 'Tren Bulanan Baris Data'
          : 'Monthly Record Trend',
      chartType: 'area',
      sql: `SELECT strftime(CAST("${dateCol.sqlName}" AS DATE), '%Y-%m') AS period, ${valueExpr} AS "${yLabel}" FROM ${DATASET_TABLE_NAME} WHERE "${dateCol.sqlName}" IS NOT NULL GROUP BY period ORDER BY period ASC LIMIT 24`,
      xKey: 'period',
      yKeys: [yLabel],
      currencyHint: chartMetricIsCurrency ? currencyHint : null,
      order: 10,
    });
  }

  // Chart 2: Top categories Bar Chart
  const usedCategories = new Set<string>();
  const primaryCat = pickBestCategoryColumn(categoryCols, usedCategories);
  if (primaryCat) {
    usedCategories.add(primaryCat.sqlName);
    const valueExpr = chartMetric
      ? `COALESCE(ROUND(SUM("${chartMetric.sqlName}"), 2), 0)`
      : 'COUNT(*)';
    const yLabel = chartMetric ? chartMetric.sqlName : 'record_count';
    specs.push({
      id: `auto_chart_cat_${primaryCat.sqlName}`,
      source: 'auto_chart',
      title: chartMetric
        ? isId
          ? `${chartMetric.originalName} per ${primaryCat.originalName}`
          : `${chartMetric.originalName} by ${primaryCat.originalName}`
        : isId
          ? `Distribusi ${primaryCat.originalName}`
          : `Records by ${primaryCat.originalName}`,
      chartType: 'bar',
      sql: `SELECT COALESCE("${primaryCat.sqlName}", 'Unknown') AS "${primaryCat.sqlName}", ${valueExpr} AS "${yLabel}" FROM ${DATASET_TABLE_NAME} GROUP BY "${primaryCat.sqlName}" ORDER BY "${yLabel}" DESC LIMIT 8`,
      xKey: primaryCat.sqlName,
      yKeys: [yLabel],
      currencyHint: chartMetricIsCurrency ? currencyHint : null,
      order: 11,
    });
  }

  // Chart 3: Secondary category breakdown (Pie if <= 6 uniques, else Bar)
  const secondaryCat = pickBestCategoryColumn(categoryCols, usedCategories);
  if (secondaryCat) {
    const usePie = secondaryCat.uniqueCount <= 6;
    const valueExpr = chartMetric
      ? `COALESCE(ROUND(SUM("${chartMetric.sqlName}"), 2), 0)`
      : 'COUNT(*)';
    const yLabel = chartMetric ? chartMetric.sqlName : 'record_count';
    specs.push({
      id: `auto_chart_cat_${secondaryCat.sqlName}`,
      source: 'auto_chart',
      title: chartMetric
        ? isId
          ? `Rincian ${secondaryCat.originalName}`
          : `${secondaryCat.originalName} Breakdown`
        : isId
          ? `Distribusi ${secondaryCat.originalName}`
          : `${secondaryCat.originalName} Distribution`,
      chartType: usePie ? 'pie' : 'bar',
      sql: `SELECT COALESCE("${secondaryCat.sqlName}", 'Unknown') AS "${secondaryCat.sqlName}", ${valueExpr} AS "${yLabel}" FROM ${DATASET_TABLE_NAME} GROUP BY "${secondaryCat.sqlName}" ORDER BY "${yLabel}" DESC LIMIT 6`,
      xKey: secondaryCat.sqlName,
      yKeys: [yLabel],
      currencyHint: chartMetricIsCurrency ? currencyHint : null,
      order: 12,
    });
  }

  return specs;
}

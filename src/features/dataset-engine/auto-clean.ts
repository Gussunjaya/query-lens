import {
  MAX_COLUMNS,
  MAX_ROWS,
  type CleaningSummary,
  type InferredColumnType,
} from './types';

export type DatasetErrorCode =
  | 'EMPTY_FILE'
  | 'TOO_MANY_ROWS'
  | 'TOO_MANY_COLUMNS'
  | 'TOO_LARGE'
  | 'INVALID_TYPE';

export class DatasetValidationError extends Error {
  constructor(public readonly code: DatasetErrorCode, message: string) {
    super(message);
    this.name = 'DatasetValidationError';
  }
}

export interface CleanedColumnMeta {
  originalName: string;
  sqlName: string;
  inferredType: InferredColumnType;
  sqlType: 'DOUBLE' | 'DATE' | 'VARCHAR';
  wasRenamed: boolean;
  wasCoercedNumeric: boolean;
  wasParsedDate: boolean;
  nullCount: number;
}

export interface CleanedDataset {
  columns: CleanedColumnMeta[];
  rows: Array<Array<string | number | null>>;
  cleaningSummary: CleaningSummary;
  currencyHint: 'IDR' | 'USD' | null;
}

const RESERVED_SQL_WORDS = new Set([
  'select', 'from', 'where', 'group', 'order', 'by', 'limit', 'offset',
  'join', 'inner', 'left', 'right', 'full', 'outer', 'on', 'as', 'and',
  'or', 'not', 'null', 'true', 'false', 'in', 'is', 'like', 'between',
  'case', 'when', 'then', 'else', 'end', 'having', 'union', 'all', 'distinct',
  'table', 'view', 'index', 'create', 'drop', 'alter', 'insert', 'update',
  'delete', 'with', 'values', 'set', 'into', 'desc', 'asc', 'primary', 'key',
  'default', 'check', 'unique', 'foreign', 'references', 'user', 'date', 'time',
]);

export function sanitizeColumnName(raw: string, index: number, used: Set<string>): string {
  const trimmed = raw.trim();
  let slug = trimmed
    .toLowerCase()
    .replace(/\(idr\)/g, ' idr')
    .replace(/\(usd\)/g, ' usd')
    .replace(/\(%?\)/g, (m) => (m.includes('%') ? ' pct' : ''))
    .replace(/%/g, ' pct')
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .replace(/_+/g, '_');

  if (!slug) {
    slug = `col_${index + 1}`;
  }
  if (/^[0-9]/.test(slug)) {
    slug = `col_${slug}`;
  }
  if (RESERVED_SQL_WORDS.has(slug)) {
    slug = `${slug}_col`;
  }
  if (slug.length > 48) {
    slug = slug.slice(0, 48).replace(/_+$/g, '');
  }

  let candidate = slug;
  let suffix = 2;
  while (used.has(candidate)) {
    candidate = `${slug}_${suffix}`;
    suffix += 1;
  }
  used.add(candidate);
  return candidate;
}

const NULL_TOKENS = new Set(['', 'null', 'n/a', 'na', 'nan', 'none', '-', '--', '#n/a']);

export function isNullToken(raw: string): boolean {
  return NULL_TOKENS.has(raw.trim().toLowerCase());
}

/**
 * Parses messy numeric strings:
 * - IDR: "Rp 42.000", "Rp1.850.000", "IDR 250.000"
 * - USD: "$1,249.50", "USD 45.2"
 * - EU decimals: "1.250.000,50"
 * - Percentages: "12.5%"
 * - Accounting negatives: "(500)" or "($1,200.00)"
 */
export function parseCleanNumber(raw: string): { value: number; hadFormatting: boolean } | null {
  const trimmed = raw.trim();
  if (!trimmed || isNullToken(trimmed)) return null;

  let working = trimmed;
  let negative = false;
  let hadFormatting = false;

  if (/^\(.*\)$/.test(working)) {
    negative = true;
    hadFormatting = true;
    working = working.slice(1, -1).trim();
  }

  if (working.startsWith('-')) {
    negative = !negative;
    working = working.slice(1).trim();
  } else if (working.startsWith('+')) {
    working = working.slice(1).trim();
  }

  if (/^(rp|idr|usd|eur|sgd|gbp|\$|€|£|¥)/i.test(working)) {
    hadFormatting = true;
    working = working.replace(/^(rp\.?|idr|usd|eur|sgd|gbp|\$|€|£|¥)\s*/i, '');
  }

  if (working.endsWith('%')) {
    hadFormatting = true;
    working = working.slice(0, -1).trim();
  }

  if (working.startsWith('-')) {
    negative = !negative;
    working = working.slice(1).trim();
  } else if (working.startsWith('+')) {
    working = working.slice(1).trim();
  }

  working = working.replace(/\s+/g, '');

  if (!/^[0-9.,]+$/.test(working) || !/[0-9]/.test(working)) {
    return null;
  }

  const hasComma = working.includes(',');
  const hasDot = working.includes('.');

  if (hasComma && hasDot) {
    hadFormatting = true;
    const lastComma = working.lastIndexOf(',');
    const lastDot = working.lastIndexOf('.');
    if (lastComma > lastDot) {
      // European / Indonesian format: 1.250.000,50
      working = working.replace(/\./g, '').replace(',', '.');
    } else {
      // US format: 1,250,000.50
      working = working.replace(/,/g, '');
    }
  } else if (hasDot) {
    const parts = working.split('.');
    if (parts.length > 2) {
      // Multiple dots are thousand separators: 1.850.000
      hadFormatting = true;
      working = working.replace(/\./g, '');
    } else if (parts.length === 2 && (parts[1]?.length ?? 0) === 3 && (parts[0]?.length ?? 0) <= 3 && trimmed.toLowerCase().includes('rp')) {
      // IDR formatted like "Rp 42.000"
      hadFormatting = true;
      working = working.replace(/\./g, '');
    } else if (parts.length === 2 && (parts[1]?.length ?? 0) === 3 && (parts[0]?.length ?? 0) >= 1 && Number(parts[0]) >= 1 && /^rp/i.test(trimmed)) {
      hadFormatting = true;
      working = working.replace(/\./g, '');
    }
  } else if (hasComma) {
    const parts = working.split(',');
    hadFormatting = true;
    if (parts.length > 2 || (parts.length === 2 && (parts[1]?.length ?? 0) === 3)) {
      // Thousand separator: 1,249 or 1,250,000
      working = working.replace(/,/g, '');
    } else {
      // Decimal comma: 12,5 or 4,8
      working = working.replace(',', '.');
    }
  }

  const num = Number(working);
  if (!Number.isFinite(num)) return null;
  const finalValue = negative ? -Math.abs(num) : num;
  return { value: finalValue, hadFormatting };
}

function isValidCalendarDate(year: number, month: number, day: number): boolean {
  if (year < 1900 || year > 2100 || month < 1 || month > 12 || day < 1 || day > 31) {
    return false;
  }
  const d = new Date(Date.UTC(year, month - 1, day));
  return d.getUTCFullYear() === year && d.getUTCMonth() === month - 1 && d.getUTCDate() === day;
}

function toIsoDate(year: number, month: number, day: number): string {
  return `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

/**
 * Parses common spreadsheet date formats into canonical YYYY-MM-DD strings.
 */
export function parseCleanDate(raw: string): { value: string; wasReformatted: boolean } | null {
  const trimmed = raw.trim();
  if (!trimmed || isNullToken(trimmed)) return null;

  // Canonical ISO date: YYYY-MM-DD
  const isoMatch = /^(\d{4})-(\d{2})-(\d{2})(?:[T\s].*)?$/.exec(trimmed);
  if (isoMatch) {
    const year = Number(isoMatch[1]);
    const month = Number(isoMatch[2]);
    const day = Number(isoMatch[3]);
    if (isValidCalendarDate(year, month, day)) {
      return { value: toIsoDate(year, month, day), wasReformatted: trimmed.length > 10 };
    }
    return null;
  }

  // Slash / dash YMD: YYYY/MM/DD
  const ymdMatch = /^(\d{4})[/.](\d{1,2})[/.](\d{1,2})$/.exec(trimmed);
  if (ymdMatch) {
    const year = Number(ymdMatch[1]);
    const month = Number(ymdMatch[2]);
    const day = Number(ymdMatch[3]);
    if (isValidCalendarDate(year, month, day)) {
      return { value: toIsoDate(year, month, day), wasReformatted: true };
    }
    return null;
  }

  // DMY or MDY: DD/MM/YYYY or MM/DD/YYYY or DD-MM-YYYY
  const dmyMatch = /^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})$/.exec(trimmed);
  if (dmyMatch) {
    const first = Number(dmyMatch[1]);
    const second = Number(dmyMatch[2]);
    const year = Number(dmyMatch[3]);
    if (first > 12 && isValidCalendarDate(year, second, first)) {
      return { value: toIsoDate(year, second, first), wasReformatted: true };
    }
    if (second > 12 && isValidCalendarDate(year, first, second)) {
      return { value: toIsoDate(year, first, second), wasReformatted: true };
    }
    if (isValidCalendarDate(year, second, first)) {
      return { value: toIsoDate(year, second, first), wasReformatted: true };
    }
    return null;
  }

  // Textual month like "12 Jan 2025" or "Jan 12, 2025"
  if (/[a-zA-Z]{3,}/.test(trimmed) && /\d{4}/.test(trimmed)) {
    const parsed = Date.parse(trimmed);
    if (!Number.isNaN(parsed)) {
      const d = new Date(parsed);
      return {
        value: toIsoDate(d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate()),
        wasReformatted: true,
      };
    }
  }

  return null;
}

export function detectCurrencyHint(headers: string[], sampleCells: string[]): 'IDR' | 'USD' | null {
  const joinedHeaders = headers.join(' ').toLowerCase();
  if (/\(idr\)|\bidr\b|rupiah/.test(joinedHeaders)) return 'IDR';
  if (/\(usd\)|\busd\b/.test(joinedHeaders)) return 'USD';
  for (const sample of sampleCells) {
    if (/^\s*rp\.?\s*\d/i.test(sample)) return 'IDR';
    if (/^\s*\$\s*\d/.test(sample)) return 'USD';
  }
  return null;
}

export function cleanDatasetMatrix(rawMatrix: string[][]): CleanedDataset {
  if (rawMatrix.length < 2) {
    throw new DatasetValidationError('EMPTY_FILE', 'File must contain a header row and at least one data row.');
  }

  const headerRow = rawMatrix[0] ?? [];
  const dataRows = rawMatrix.slice(1);

  if (headerRow.length === 0) {
    throw new DatasetValidationError('EMPTY_FILE', 'No columns detected.');
  }
  if (headerRow.length > MAX_COLUMNS) {
    throw new DatasetValidationError(
      'TOO_MANY_COLUMNS',
      `Dataset has ${headerRow.length} columns; maximum is ${MAX_COLUMNS}.`,
    );
  }
  if (dataRows.length > MAX_ROWS) {
    throw new DatasetValidationError(
      'TOO_MANY_ROWS',
      `Dataset has ${dataRows.length} rows; maximum is ${MAX_ROWS}.`,
    );
  }

  const usedNames = new Set<string>();
  const headersMeta = headerRow.map((rawName, idx) => {
    const originalName = rawName.trim() || `Column ${idx + 1}`;
    const sqlName = sanitizeColumnName(originalName, idx, usedNames);
    return {
      originalName,
      sqlName,
      wasRenamed: sqlName !== originalName,
    };
  });

  const colCount = headersMeta.length;
  const rowCount = dataRows.length;

  const sampleForCurrency: string[] = [];
  for (let r = 0; r < Math.min(20, rowCount); r += 1) {
    const row = dataRows[r] ?? [];
    for (let c = 0; c < colCount; c += 1) {
      const val = row[c] ?? '';
      if (val) sampleForCurrency.push(val);
    }
  }
  const currencyHint = detectCurrencyHint(
    headersMeta.map((h) => h.originalName),
    sampleForCurrency,
  );

  const columns: CleanedColumnMeta[] = [];
  const coercedColumnsData: Array<Array<string | number | null>> = [];
  let totalNullCells = 0;

  for (let c = 0; c < colCount; c += 1) {
    const meta = headersMeta[c]!;
    let nonNullCount = 0;
    let nullCount = 0;
    let numberHits = 0;
    let numberFormattedHits = 0;
    let dateHits = 0;
    let dateReformattedHits = 0;
    const uniqueValues = new Set<string>();

    const parsedNumbers: Array<number | null> = new Array(rowCount);
    const parsedDates: Array<string | null> = new Array(rowCount);
    const rawStrings: Array<string | null> = new Array(rowCount);

    for (let r = 0; r < rowCount; r += 1) {
      const raw = (dataRows[r]?.[c] ?? '').trim();
      if (isNullToken(raw)) {
        nullCount += 1;
        parsedNumbers[r] = null;
        parsedDates[r] = null;
        rawStrings[r] = null;
        continue;
      }

      nonNullCount += 1;
      rawStrings[r] = raw;
      if (uniqueValues.size <= 500) {
        uniqueValues.add(raw);
      }

      const numResult = parseCleanNumber(raw);
      if (numResult !== null) {
        numberHits += 1;
        if (numResult.hadFormatting) numberFormattedHits += 1;
        parsedNumbers[r] = numResult.value;
      } else {
        parsedNumbers[r] = null;
      }

      const dateResult = parseCleanDate(raw);
      if (dateResult !== null) {
        dateHits += 1;
        if (dateResult.wasReformatted) dateReformattedHits += 1;
        parsedDates[r] = dateResult.value;
      } else {
        parsedDates[r] = null;
      }
    }

    totalNullCells += nullCount;

    // Infer column type
    const isLikelyId =
      /(^|_)id$|code|sku|zip|postal|phone/.test(meta.sqlName) &&
      numberFormattedHits === 0;

    let inferredType: InferredColumnType = 'text';
    let sqlType: 'DOUBLE' | 'DATE' | 'VARCHAR' = 'VARCHAR';
    let wasCoercedNumeric = false;
    let wasParsedDate = false;
    let columnValues: Array<string | number | null> = rawStrings;

    if (nonNullCount > 0 && dateHits / nonNullCount >= 0.8) {
      inferredType = 'date';
      sqlType = 'DATE';
      wasParsedDate = dateReformattedHits > 0;
      columnValues = parsedDates;
    } else if (nonNullCount > 0 && !isLikelyId && numberHits / nonNullCount >= 0.8) {
      inferredType = 'number';
      sqlType = 'DOUBLE';
      wasCoercedNumeric = numberFormattedHits > 0;
      columnValues = parsedNumbers;
    } else {
      const uniqueRatio = nonNullCount > 0 ? uniqueValues.size / nonNullCount : 1;
      inferredType = uniqueValues.size <= 40 || uniqueRatio <= 0.35 ? 'category' : 'text';
      sqlType = 'VARCHAR';
      columnValues = rawStrings;
    }

    columns.push({
      originalName: meta.originalName,
      sqlName: meta.sqlName,
      inferredType,
      sqlType,
      wasRenamed: meta.wasRenamed,
      wasCoercedNumeric,
      wasParsedDate,
      nullCount,
    });
    coercedColumnsData.push(columnValues);
  }

  const rows: Array<Array<string | number | null>> = new Array(rowCount);
  for (let r = 0; r < rowCount; r += 1) {
    const row: Array<string | number | null> = new Array(colCount);
    for (let c = 0; c < colCount; c += 1) {
      row[c] = coercedColumnsData[c]![r] ?? null;
    }
    rows[r] = row;
  }

  const cleaningSummary: CleaningSummary = {
    renamedColumns: columns.filter((col) => col.wasRenamed).length,
    coercedNumericColumns: columns.filter((col) => col.wasCoercedNumeric).map((col) => col.originalName),
    parsedDateColumns: columns.filter((col) => col.wasParsedDate).map((col) => col.originalName),
    nullCellsDetected: totalNullCells,
  };

  return {
    columns,
    rows,
    cleaningSummary,
    currencyHint,
  };
}

import { describe, expect, it } from 'vitest';
import {
  cleanDatasetMatrix,
  DatasetValidationError,
  parseCleanDate,
  parseCleanNumber,
  sanitizeColumnName,
} from '@/features/dataset-engine/auto-clean';

describe('sanitizeColumnName', () => {
  it('normalizes currency headers, spaces, punctuation, and reserved SQL words', () => {
    const used = new Set<string>();
    expect(sanitizeColumnName('Total Revenue (IDR)', 0, used)).toBe('total_revenue_idr');
    expect(sanitizeColumnName('Order', 1, used)).toBe('order_col');
    expect(sanitizeColumnName('Order', 2, used)).toBe('order_col_2');
    expect(sanitizeColumnName('2026 Sales %', 3, used)).toBe('col_2026_sales_pct');
    expect(sanitizeColumnName('   ', 4, used)).toBe('col_5');
  });
});

describe('parseCleanNumber', () => {
  it('parses IDR, USD, EU decimals, percentages, and accounting negatives', () => {
    expect(parseCleanNumber('Rp 42.000')).toEqual({ value: 42000, hadFormatting: true });
    expect(parseCleanNumber('Rp 1.850.000')).toEqual({ value: 1850000, hadFormatting: true });
    expect(parseCleanNumber('$1,249.50')).toEqual({ value: 1249.5, hadFormatting: true });
    expect(parseCleanNumber('-$54.21')).toEqual({ value: -54.21, hadFormatting: true });
    expect(parseCleanNumber('($1,200.00)')).toEqual({ value: -1200, hadFormatting: true });
    expect(parseCleanNumber('1.250.000,50')).toEqual({ value: 1250000.5, hadFormatting: true });
    expect(parseCleanNumber('12.5%')).toEqual({ value: 12.5, hadFormatting: true });
    expect(parseCleanNumber('42')).toEqual({ value: 42, hadFormatting: false });
    expect(parseCleanNumber('N/A')).toBeNull();
    expect(parseCleanNumber('Jakarta')).toBeNull();
  });
});

describe('parseCleanDate', () => {
  it('parses ISO, YMD, DMY, and textual dates to YYYY-MM-DD', () => {
    expect(parseCleanDate('2026-08-09')).toEqual({ value: '2026-08-09', wasReformatted: false });
    expect(parseCleanDate('2026/8/9')).toEqual({ value: '2026-08-09', wasReformatted: true });
    expect(parseCleanDate('25/12/2026')).toEqual({ value: '2026-12-25', wasReformatted: true });
    expect(parseCleanDate('05/21/2026')).toEqual({ value: '2026-05-21', wasReformatted: true });
    expect(parseCleanDate('not-a-date')).toBeNull();
  });
});

describe('cleanDatasetMatrix', () => {
  it('coerces messy currency columns, dates, counts nulls, and detects IDR hint', () => {
    const matrix = [
      ['Order Date', 'City', 'Total Revenue (IDR)', 'Customer Rating'],
      ['2026/05/01', 'Jakarta', 'Rp 120.000', '4.8'],
      ['2026-05-02', 'Bandung', 'Rp 85.000', ''],
      ['03/05/2026', 'Bali', 'Rp 1.250.000', '4.5'],
    ];

    const cleaned = cleanDatasetMatrix(matrix);
    expect(cleaned.currencyHint).toBe('IDR');
    expect(cleaned.columns.map((c) => c.sqlType)).toEqual(['DATE', 'VARCHAR', 'DOUBLE', 'DOUBLE']);
    expect(cleaned.cleaningSummary.renamedColumns).toBe(4);
    expect(cleaned.cleaningSummary.coercedNumericColumns).toEqual(['Total Revenue (IDR)']);
    expect(cleaned.cleaningSummary.parsedDateColumns).toEqual(['Order Date']);
    expect(cleaned.cleaningSummary.nullCellsDetected).toBe(1);
    expect(cleaned.rows[0]).toEqual(['2026-05-01', 'Jakarta', 120000, 4.8]);
    expect(cleaned.rows[2]).toEqual(['2026-05-03', 'Bali', 1250000, 4.5]);
  });

  it('rejects empty files and >100 columns', () => {
    expect(() => cleanDatasetMatrix([['A']])).toThrow(DatasetValidationError);
    const wideHeaders = Array.from({ length: 101 }, (_, i) => `Col ${i}`);
    expect(() => cleanDatasetMatrix([wideHeaders, wideHeaders])).toThrow(DatasetValidationError);
  });
});

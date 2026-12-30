import type { CellValue } from './types';

const FORMULA_PREFIX_RE = /^[=+\-@\t\r]/;

/**
 * Parses an RFC-4180 CSV string into a 2D array of string cells.
 * Handles quoted fields, escaped quotes (""), CRLF/LF/CR newlines, and UTF-8 BOM.
 */
export function parseCsvToMatrix(rawText: string): string[][] {
  const text = rawText.charCodeAt(0) === 0xfeff ? rawText.slice(1) : rawText;
  const rows: string[][] = [];
  let currentRow: string[] = [];
  let currentField = '';
  let inQuotes = false;

  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];

    if (inQuotes) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          currentField += '"';
          i += 1;
        } else {
          inQuotes = false;
        }
      } else {
        currentField += ch;
      }
      continue;
    }

    if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      currentRow.push(currentField);
      currentField = '';
    } else if (ch === '\r') {
      if (text[i + 1] === '\n') {
        i += 1;
      }
      currentRow.push(currentField);
      rows.push(currentRow);
      currentRow = [];
      currentField = '';
    } else if (ch === '\n') {
      currentRow.push(currentField);
      rows.push(currentRow);
      currentRow = [];
      currentField = '';
    } else {
      currentField += ch;
    }
  }

  if (currentField.length > 0 || currentRow.length > 0) {
    currentRow.push(currentField);
    rows.push(currentRow);
  }

  // Drop trailing completely empty lines
  return rows.filter((row) => row.some((cell) => cell.trim() !== ''));
}

function escapeCsvCell(value: string): string {
  if (value.includes('"') || value.includes(',') || value.includes('\n') || value.includes('\r')) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

/**
 * Neutralizes CSV formula injection for spreadsheet applications (Excel / Sheets / LibreOffice).
 * Any string value whose raw or trimmed text begins with =, +, -, @, \t, or \r is prefixed with '.
 */
export function sanitizeCsvCell(value: CellValue | unknown): string {
  if (value === null || value === undefined) return '';
  if (typeof value === 'number') {
    return Number.isFinite(value) ? String(value) : '';
  }
  if (typeof value === 'boolean') {
    return value ? 'true' : 'false';
  }
  const str = String(value);
  if (str.length === 0) return '';
  if (FORMULA_PREFIX_RE.test(str) || FORMULA_PREFIX_RE.test(str.trimStart())) {
    return `'${str}`;
  }
  return str;
}

export function matrixToCsv(rows: string[][]): string {
  return rows.map((row) => row.map((cell) => escapeCsvCell(cell)).join(',')).join('\n');
}

export function exportRowsToSafeCsv(
  rows: Array<Record<string, CellValue | unknown>>,
  columns?: string[],
): string {
  const cols =
    columns && columns.length > 0
      ? columns
      : rows.length > 0
        ? Object.keys(rows[0] ?? {})
        : [];
  if (cols.length === 0) return '';

  const headerLine = cols.map((col) => escapeCsvCell(sanitizeCsvCell(col))).join(',');
  const dataLines = rows.map((row) =>
    cols.map((col) => escapeCsvCell(sanitizeCsvCell(row[col]))).join(','),
  );
  return [headerLine, ...dataLines].join('\n');
}

export function triggerCsvDownload(fileName: string, csvContent: string): void {
  const safeName = fileName.replace(/[^a-zA-Z0-9._-]/g, '_');
  const blob = new Blob(['\ufeff', csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', safeName.endsWith('.csv') ? safeName : `${safeName}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

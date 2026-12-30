import type { CellValue } from './types';

function formatEpochAsDate(epochMs: number): string {
  const d = new Date(epochMs);
  if (Number.isNaN(d.getTime())) return String(epochMs);
  return d.toISOString().slice(0, 10);
}

/**
 * Converts Apache Arrow / DuckDB-Wasm return values (BigInt, Date, TypedArray,
 * Decimal structs, epoch numbers for date/timestamp columns) into plain JSON-safe values.
 */
export function normalizeArrowValue(value: unknown, fieldTypeHint?: string): CellValue {
  if (value === null || value === undefined) return null;

  if (typeof value === 'bigint') {
    const asNumber = Number(value);
    if (Number.isSafeInteger(asNumber)) {
      if (fieldTypeHint && /date/i.test(fieldTypeHint)) {
        return formatEpochAsDate(asNumber);
      }
      return asNumber;
    }
    return value.toString();
  }

  if (typeof value === 'number') {
    if (!Number.isFinite(value)) return null;
    if (fieldTypeHint && /date32/i.test(fieldTypeHint)) {
      // Arrow Date32 may surface as days since epoch or ms depending on DuckDB build
      const ms = Math.abs(value) < 1_000_000 ? value * 86_400_000 : value;
      return formatEpochAsDate(ms);
    }
    if (fieldTypeHint && /date|timestamp/i.test(fieldTypeHint) && Math.abs(value) > 100_000_000) {
      return formatEpochAsDate(value);
    }
    return value;
  }

  if (typeof value === 'boolean') return value;

  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? null : value.toISOString().slice(0, 10);
  }

  if (typeof value === 'string') {
    return value;
  }

  if (ArrayBuffer.isView(value)) {
    return String(value);
  }

  if (typeof value === 'object') {
    const maybeToString = (value as { toString?: () => string }).toString;
    if (typeof maybeToString === 'function') {
      const str = maybeToString.call(value);
      if (str !== '[object Object]') {
        const asNum = Number(str);
        return Number.isFinite(asNum) && str.trim() !== '' ? asNum : str;
      }
    }
    try {
      return JSON.stringify(value);
    } catch {
      return String(value);
    }
  }

  return String(value);
}

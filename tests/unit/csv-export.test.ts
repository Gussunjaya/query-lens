import { describe, expect, it } from 'vitest';
import {
  exportRowsToSafeCsv,
  parseCsvToMatrix,
  sanitizeCsvCell,
} from '@/features/dataset-engine/csv-parser';

describe('parseCsvToMatrix', () => {
  it('handles quoted commas, escaped quotes, and BOM', () => {
    const csv = '\ufeffItem,Note,Price\r\n"Coffee, Iced","He said ""hi""","Rp 42.000"\n';
    expect(parseCsvToMatrix(csv)).toEqual([
      ['Item', 'Note', 'Price'],
      ['Coffee, Iced', 'He said "hi"', 'Rp 42.000'],
    ]);
  });
});

describe('sanitizeCsvCell & exportRowsToSafeCsv', () => {
  it('neutralizes CSV formula-injection payloads', () => {
    expect(sanitizeCsvCell('=SUM(A1:A5)')).toBe("'=SUM(A1:A5)");
    expect(sanitizeCsvCell('+cmd|\' /C calc\'!A0')).toBe("'+cmd|' /C calc'!A0");
    expect(sanitizeCsvCell('-1+1')).toBe("'-1+1");
    expect(sanitizeCsvCell('@SUM(1+1)')).toBe("'@SUM(1+1)");
    expect(sanitizeCsvCell('\t=1+2')).toBe("'\t=1+2");
    expect(sanitizeCsvCell('\r=1+2')).toBe("'\r=1+2");
    expect(sanitizeCsvCell('  =HYPERLINK("http://evil")')).toBe("'  =HYPERLINK(\"http://evil\")");
    // Numeric primitives remain plain numbers (not prefixed)
    expect(sanitizeCsvCell(-54.21)).toBe('-54.21');
  });

  it('exports RFC-4180 CSV with sanitized formula cells', () => {
    const csv = exportRowsToSafeCsv(
      [{ name: '=CMD()', amount: 1500, note: 'hello, world' }],
      ['name', 'amount', 'note'],
    );
    expect(csv).toBe('name,amount,note\n\'=CMD(),1500,"hello, world"');
  });
});

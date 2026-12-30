import { describe, expect, it } from 'vitest';
import {
  formatCompactNumber,
  formatMetricValue,
  formatPeriodLabel,
} from '@/lib/utils';

describe('localized formatting utils', () => {
  it('uses Indonesian suffixes (rb, jt, miliar) when locale is id and K/M/B for en', () => {
    expect(formatMetricValue(14_250_000, 'id', { currencyHint: 'IDR' })).toBe('Rp 14,25 jt');
    expect(formatMetricValue(1_240_000_000, 'id', { currencyHint: 'IDR' })).toBe('Rp 1,24 miliar');
    expect(formatMetricValue(14_250_000, 'en', { currencyHint: 'IDR' })).toBe('Rp 14.25M');
    expect(formatMetricValue(1_240_000_000, 'en', { currencyHint: 'IDR' })).toBe('Rp 1.24B');

    expect(formatMetricValue(2_500_000, 'id', { currencyHint: 'USD' })).toBe('$2,5 jt');
    expect(formatMetricValue(2_500_000, 'en', { currencyHint: 'USD' })).toBe('$2.5M');
  });

  it('formats Y-axis compact numbers consistently starting at 1,000', () => {
    expect(formatCompactNumber(45_000, 'id')).toBe('45 rb');
    expect(formatCompactNumber(2_500_000, 'id')).toBe('2,5 jt');
    expect(formatCompactNumber(1_200_000_000, 'id')).toBe('1,2 miliar');

    expect(formatCompactNumber(45_000, 'en')).toBe('45K');
    expect(formatCompactNumber(2_500_000, 'en')).toBe('2.5M');
    expect(formatCompactNumber(1_200_000_000, 'en')).toBe('1.2B');
  });

  it('formats YYYY-MM and YYYY-MM-DD consistently for chart axes and tooltips', () => {
    expect(formatPeriodLabel('2026-08', 'id', 'axis')).toBe('Agu 2026');
    expect(formatPeriodLabel('2026-08', 'en', 'axis')).toBe('Aug 2026');
    expect(formatPeriodLabel('2026-08-09', 'id', 'tooltip')).toBe('9 Agu 2026');
    expect(formatPeriodLabel('2026-08-09', 'en', 'tooltip')).toBe('Aug 9, 2026');
    expect(formatPeriodLabel('Jakarta', 'id', 'axis')).toBe('Jakarta');
  });
});

import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import type { Locale } from '@/lib/i18n/types';

export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}

export function getIntlLocale(locale: Locale): string {
  return locale === 'id' ? 'id-ID' : 'en-US';
}

const YEAR_MONTH_RE = /^(\d{4})-(\d{2})$/;
const ISO_DATE_RE = /^(\d{4})-(\d{2})-(\d{2})(?:[T\s].*)?$/;

function formatShortSuffix(
  num: number,
  locale: Locale,
  options?: { maxFractionDigits?: number; useFullBillionId?: boolean },
): string {
  const intlLocale = getIntlLocale(locale);
  const abs = Math.abs(num);
  const maxFrac = options?.maxFractionDigits ?? 2;
  const fmt = (divisor: number) =>
    new Intl.NumberFormat(intlLocale, {
      maximumFractionDigits: maxFrac,
    }).format(num / divisor);

  if (locale === 'id') {
    if (abs >= 1_000_000_000) {
      return `${fmt(1_000_000_000)} ${options?.useFullBillionId ? 'miliar' : 'M'}`;
    }
    if (abs >= 1_000_000) {
      return `${fmt(1_000_000)} jt`;
    }
    if (abs >= 1_000) {
      return `${fmt(1_000)} rb`;
    }
    return new Intl.NumberFormat(intlLocale, { maximumFractionDigits: maxFrac }).format(num);
  }

  if (abs >= 1_000_000_000) return `${fmt(1_000_000_000)}B`;
  if (abs >= 1_000_000) return `${fmt(1_000_000)}M`;
  if (abs >= 1_000) return `${fmt(1_000)}K`;
  return new Intl.NumberFormat(intlLocale, { maximumFractionDigits: maxFrac }).format(num);
}

export function formatCompactNumber(value: number, locale: Locale): string {
  if (!Number.isFinite(value)) return '—';
  return formatShortSuffix(value, locale, {
    maxFractionDigits: Math.abs(value) >= 1_000 ? 1 : 2,
    useFullBillionId: true,
  });
}

export function formatMetricValue(
  value: unknown,
  locale: Locale,
  options?: { currencyHint?: 'IDR' | 'USD' | null; isPercentage?: boolean; isRating?: boolean },
): string {
  if (value === null || value === undefined || value === '') return '—';
  const num = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(num)) return String(value);

  const intlLocale = getIntlLocale(locale);

  if (options?.isPercentage) {
    return `${new Intl.NumberFormat(intlLocale, {
      maximumFractionDigits: 1,
    }).format(num)}%`;
  }

  if (options?.isRating) {
    return new Intl.NumberFormat(intlLocale, {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(num);
  }

  if (options?.currencyHint === 'IDR') {
    const abs = Math.abs(num);
    if (abs >= 1_000_000) {
      const sign = num < 0 ? '-' : '';
      const formatted = formatShortSuffix(abs, locale, {
        maxFractionDigits: 2,
        useFullBillionId: true,
      });
      return `${sign}Rp ${formatted}`;
    }
    return new Intl.NumberFormat(intlLocale, {
      style: 'currency',
      currency: 'IDR',
      maximumFractionDigits: 0,
    }).format(num);
  }

  if (options?.currencyHint === 'USD') {
    const abs = Math.abs(num);
    if (abs >= 1_000_000) {
      const sign = num < 0 ? '-' : '';
      const formatted = formatShortSuffix(abs, locale, {
        maxFractionDigits: 2,
        useFullBillionId: true,
      });
      return `${sign}$${formatted}`;
    }
    return new Intl.NumberFormat(intlLocale, {
      style: 'currency',
      currency: 'USD',
      maximumFractionDigits: abs >= 1_000 ? 0 : 2,
    }).format(num);
  }

  return new Intl.NumberFormat(intlLocale, {
    maximumFractionDigits: Number.isInteger(num) ? 0 : 2,
  }).format(num);
}

/**
 * Formats ISO date / year-month strings consistently for chart axes and tooltips.
 * Non-date strings are returned untouched.
 */
export function formatPeriodLabel(
  value: unknown,
  locale: Locale,
  variant: 'axis' | 'tooltip' = 'axis',
): string {
  const str = String(value ?? '');
  if (!str) return '';

  const intlLocale = getIntlLocale(locale);

  const ymMatch = YEAR_MONTH_RE.exec(str);
  if (ymMatch) {
    const year = Number(ymMatch[1]);
    const month = Number(ymMatch[2]);
    if (month >= 1 && month <= 12) {
      const date = new Date(Date.UTC(year, month - 1, 1));
      return new Intl.DateTimeFormat(intlLocale, {
        month: 'short',
        year: 'numeric',
        timeZone: 'UTC',
      }).format(date);
    }
  }

  const isoMatch = ISO_DATE_RE.exec(str);
  if (isoMatch) {
    const year = Number(isoMatch[1]);
    const month = Number(isoMatch[2]);
    const day = Number(isoMatch[3]);
    if (month >= 1 && month <= 12 && day >= 1 && day <= 31) {
      const date = new Date(Date.UTC(year, month - 1, day));
      if (variant === 'axis') {
        return new Intl.DateTimeFormat(intlLocale, {
          month: 'short',
          day: 'numeric',
          timeZone: 'UTC',
        }).format(date);
      }
      return new Intl.DateTimeFormat(intlLocale, {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        timeZone: 'UTC',
      }).format(date);
    }
  }

  return str;
}

export function formatFileSize(bytes: number, locale: Locale): string {
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) {
    return `${new Intl.NumberFormat(getIntlLocale(locale), { maximumFractionDigits: 1 }).format(kb)} KB`;
  }
  const mb = kb / 1024;
  return `${new Intl.NumberFormat(getIntlLocale(locale), { maximumFractionDigits: 2 }).format(mb)} MB`;
}

export function formatDateForLocale(date: Date, locale: Locale): string {
  return new Intl.DateTimeFormat(getIntlLocale(locale), {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  }).format(date);
}

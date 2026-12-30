import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import type { Locale } from '@/lib/i18n/types';

export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}

export function getIntlLocale(locale: Locale): string {
  return locale === 'id' ? 'id-ID' : 'en-US';
}

export function formatCompactNumber(value: number, locale: Locale): string {
  if (!Number.isFinite(value)) return '—';
  return new Intl.NumberFormat(getIntlLocale(locale), {
    notation: Math.abs(value) >= 100_000 ? 'compact' : 'standard',
    maximumFractionDigits: Math.abs(value) >= 100_000 ? 1 : 2,
  }).format(value);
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
    if (abs >= 1_000_000_000) {
      return `Rp ${new Intl.NumberFormat(intlLocale, { maximumFractionDigits: 2 }).format(num / 1_000_000_000)}B`;
    }
    if (abs >= 1_000_000) {
      return `Rp ${new Intl.NumberFormat(intlLocale, { maximumFractionDigits: 2 }).format(num / 1_000_000)}M`;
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
      return `$${new Intl.NumberFormat(intlLocale, { maximumFractionDigits: 2 }).format(num / 1_000_000)}M`;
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

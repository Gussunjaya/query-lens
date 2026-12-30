import { en } from './en';
import { id } from './id';
import type { Locale, Translations } from './types';

export const TRANSLATIONS: Record<Locale, Translations> = {
  en,
  id,
};

export function getTranslations(locale: Locale): Translations {
  return TRANSLATIONS[locale];
}

export type { Locale, Translations };

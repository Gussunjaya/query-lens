'use client';

import * as React from 'react';
import { motion } from 'motion/react';
import type { Locale } from '@/lib/i18n/types';
import { cn } from '@/lib/utils';

interface LocaleToggleProps {
  locale: Locale;
  onChange: (locale: Locale) => void;
}

export function LocaleToggle({ locale, onChange }: LocaleToggleProps) {
  const pillId = React.useId();

  return (
    <div
      className="inline-flex rounded-md border border-[var(--border-default)] bg-[var(--bg-subtle)] p-0.5"
      role="group"
      aria-label="Language"
    >
      {(['en', 'id'] as const).map((lang) => {
        const active = locale === lang;
        return (
          <button
            key={lang}
            type="button"
            onClick={() => onChange(lang)}
            className={cn(
              'relative cursor-pointer rounded px-2 py-1 text-[11px] font-medium uppercase transition-[color] duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]',
              active
                ? 'text-[var(--text-primary)]'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]',
            )}
          >
            {active ? (
              <motion.span
                layoutId={`locale-pill-${pillId}`}
                transition={{ type: 'spring', stiffness: 460, damping: 34 }}
                className="absolute inset-0 rounded bg-[var(--bg-surface)] shadow-xs"
                aria-hidden="true"
              />
            ) : null}
            <span className="relative z-10">{lang}</span>
          </button>
        );
      })}
    </div>
  );
}

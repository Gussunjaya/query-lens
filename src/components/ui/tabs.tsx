'use client';

import * as React from 'react';
import { motion } from 'motion/react';
import { cn } from '@/lib/utils';

export interface TabOption<T extends string> {
  value: T;
  label: string;
  icon?: React.ReactNode;
  badge?: string | number;
}

export interface TabsProps<T extends string> {
  value: T;
  onChange: (value: T) => void;
  options: Array<TabOption<T>>;
  ariaLabel: string;
  className?: string;
}

export function Tabs<T extends string>({
  value,
  onChange,
  options,
  ariaLabel,
  className,
}: TabsProps<T>) {
  const pillId = React.useId();

  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      className={cn(
        'inline-flex items-center gap-1 rounded-lg border border-[var(--border-default)] bg-[var(--bg-subtle)] p-1',
        className,
      )}
    >
      {options.map((option) => {
        const active = option.value === value;
        return (
          <button
            key={option.value}
            role="tab"
            type="button"
            aria-selected={active}
            onClick={() => onChange(option.value)}
            className={cn(
              'relative inline-flex cursor-pointer items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-[color] duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]',
              active
                ? 'text-[var(--text-primary)]'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]',
            )}
          >
            {active ? (
              <motion.span
                layoutId={`tab-pill-${pillId}`}
                transition={{ type: 'spring', stiffness: 460, damping: 34 }}
                className="absolute inset-0 rounded-md bg-[var(--bg-surface)] shadow-xs"
                aria-hidden="true"
              />
            ) : null}
            <span className="relative z-10 inline-flex items-center gap-1.5">
              {option.icon ? <span aria-hidden="true">{option.icon}</span> : null}
              <span>{option.label}</span>
              {option.badge !== undefined ? (
                <span className="ml-0.5 rounded-full bg-[var(--accent-soft)] px-1.5 py-0.2 text-[10px] font-medium tabular-nums text-[var(--accent-text)]">
                  {option.badge}
                </span>
              ) : null}
            </span>
          </button>
        );
      })}
    </div>
  );
}

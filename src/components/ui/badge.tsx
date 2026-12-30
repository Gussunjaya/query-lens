import * as React from 'react';
import { cn } from '@/lib/utils';

export type BadgeVariant = 'default' | 'accent' | 'warning' | 'danger' | 'outline';

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: BadgeVariant;
}

const BADGE_CLASSES: Record<BadgeVariant, string> = {
  default: 'bg-[var(--bg-subtle)] text-[var(--text-secondary)] border border-transparent',
  accent: 'bg-[var(--accent-soft)] text-[var(--accent-text)] border border-[var(--accent)]/25',
  warning: 'bg-[var(--warning-soft)] text-[var(--warning)] border border-[var(--warning)]/25',
  danger: 'bg-[var(--danger-soft)] text-[var(--danger)] border border-[var(--danger)]/25',
  outline: 'bg-transparent text-[var(--text-secondary)] border border-[var(--border-default)]',
};

export function Badge({ className, variant = 'default', ...props }: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium whitespace-nowrap',
        BADGE_CLASSES[variant],
        className,
      )}
      {...props}
    />
  );
}

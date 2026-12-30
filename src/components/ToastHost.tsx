'use client';

import * as React from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { AlertCircle, CheckCircle2, Info } from 'lucide-react';
import { useQueryLensStore } from '@/lib/store';

export function ToastHost() {
  const toast = useQueryLensStore((s) => s.toast);
  const clearToast = useQueryLensStore((s) => s.clearToast);
  const prefersReduced = useReducedMotion();

  React.useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => clearToast(), 2400);
    return () => window.clearTimeout(timer);
  }, [toast, clearToast]);

  return (
    <div
      className="no-print pointer-events-none fixed bottom-4 left-1/2 z-50 -translate-x-1/2"
      aria-live="polite"
      role="status"
    >
      <AnimatePresence>
        {toast ? (
          <motion.div
            key={toast.id}
            initial={prefersReduced ? false : { opacity: 0, y: 12, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={prefersReduced ? undefined : { opacity: 0, y: 8, scale: 0.96 }}
            transition={{ type: 'spring', stiffness: 460, damping: 32 }}
            className="pointer-events-auto inline-flex items-center gap-2 rounded-full border border-[var(--border-default)] bg-[var(--bg-surface)] px-3.5 py-2 text-xs font-medium text-[var(--text-primary)] shadow-lg"
          >
            {toast.tone === 'success' ? (
              <CheckCircle2 className="h-3.5 w-3.5 text-[var(--accent)]" aria-hidden="true" />
            ) : toast.tone === 'warning' ? (
              <AlertCircle className="h-3.5 w-3.5 text-[var(--warning)]" aria-hidden="true" />
            ) : (
              <Info className="h-3.5 w-3.5 text-[var(--text-secondary)]" aria-hidden="true" />
            )}
            <span>{toast.message}</span>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}

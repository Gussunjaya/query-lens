'use client';

import * as React from 'react';
import { motion, useReducedMotion } from 'motion/react';
import {
  AlertCircle,
  Check,
  Code2,
  Copy,
  Download,
  Loader2,
  Pin,
  Send,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ChartErrorBoundary } from '@/features/dashboard-canvas/ChartErrorBoundary';
import { ChartRenderer } from '@/features/dashboard-canvas/ChartRenderer';
import { SqlInspectModal } from '@/features/dashboard-canvas/SqlInspectModal';
import {
  exportRowsToSafeCsv,
  triggerCsvDownload,
} from '@/features/dataset-engine/csv-parser';
import type { DashboardCard, DatasetSession } from '@/features/dataset-engine/types';
import { getTranslations, type Locale } from '@/lib/i18n';
import { useQueryLensStore } from '@/lib/store';
import { useAiAnalyst } from './useAiAnalyst';

export interface AiAnalystPanelProps {
  session: DatasetSession;
  locale: Locale;
}

export function AiAnalystPanel({ session, locale }: AiAnalystPanelProps) {
  const t = getTranslations(locale);
  const messages = useQueryLensStore((s) => s.messages);
  const suggestions = useQueryLensStore((s) => s.suggestions);
  const pinnedCards = useQueryLensStore((s) => s.cards);
  const pinCard = useQueryLensStore((s) => s.pinCard);
  const clearMessages = useQueryLensStore((s) => s.clearMessages);
  const hasByokKey = useQueryLensStore((s) => s.hasByokKey);
  const quotaRemaining = useQueryLensStore((s) => s.quotaRemaining);
  const showToast = useQueryLensStore((s) => s.showToast);
  const triggerPetEvent = useQueryLensStore((s) => s.triggerPetEvent);
  const prefersReduced = useReducedMotion();

  const { isBusy, askQuestion } = useAiAnalyst(session);
  const [draft, setDraft] = React.useState('');
  const [inspectCard, setInspectCard] = React.useState<DashboardCard | null>(null);
  const [copiedId, setCopiedId] = React.useState<string | null>(null);
  const scrollEndRef = React.useRef<HTMLDivElement | null>(null);
  const composerRef = React.useRef<HTMLTextAreaElement | null>(null);

  // Global Ctrl+K / Cmd+K shortcut to focus AI composer
  React.useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        composerRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const lastMessageStatus = messages[messages.length - 1]?.status;
  React.useEffect(() => {
    scrollEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages.length, lastMessageStatus]);

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    if (!draft.trim() || isBusy) return;
    const text = draft;
    setDraft('');
    void askQuestion(text);
  };

  const handleCopySql = async (id: string, sql: string) => {
    try {
      await navigator.clipboard.writeText(sql);
      setCopiedId(id);
      showToast(t.toast.sqlCopied, 'success');
      triggerPetEvent('happy', t.pet.moodCopied);
      window.setTimeout(() => setCopiedId(null), 1600);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleDownloadCsv = (card: DashboardCard) => {
    const csv = exportRowsToSafeCsv(card.rows);
    const slug = card.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    triggerCsvDownload(`${slug || 'ai-result'}.csv`, csv);
    showToast(t.toast.csvExported, 'success');
    triggerPetEvent('happy', t.pet.moodExported);
  };

  const handlePin = (card: DashboardCard) => {
    pinCard(card);
    showToast(t.toast.cardPinned, 'success');
    triggerPetEvent('happy', t.pet.moodPinned);
  };

  return (
    <aside
      aria-label={t.ai.title}
      className="no-print flex h-full min-h-[520px] flex-col bg-[var(--bg-surface)] lg:min-h-0"
    >
      <div className="flex shrink-0 items-center justify-between gap-2 border-b border-[var(--border-default)] bg-[var(--bg-subtle)]/50 px-4 py-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 shrink-0 text-[var(--accent)]" aria-hidden="true" />
            <h2 className="truncate text-sm font-semibold text-[var(--text-primary)]">
              {t.ai.title}
            </h2>
            {hasByokKey ? (
              <Badge variant="accent">{t.ai.byokActiveBadge}</Badge>
            ) : quotaRemaining !== null ? (
              <Badge variant="outline" className="font-mono-tabular">
                {quotaRemaining} {t.ai.quotaRemaining}
              </Badge>
            ) : null}
          </div>
          <p className="mt-0.5 truncate text-[11px] text-[var(--text-secondary)]">
            {t.ai.subtitle}
          </p>
        </div>

        {messages.length > 0 ? (
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8"
            onClick={clearMessages}
            aria-label={t.ai.clearChat}
            title={t.ai.clearChat}
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
          </Button>
        ) : null}
      </div>

      <div className="flex-1 space-y-4 overflow-y-auto overscroll-contain p-4">
        {messages.length === 0 ? (
          <div className="space-y-4">
            <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
              {t.ai.emptyPrompt}
            </p>

            {suggestions.length > 0 ? (
              <div className="space-y-2">
                <div className="text-[11px] font-medium text-[var(--text-muted)]">
                  {t.ai.suggestedHeading}
                </div>
                <div className="flex flex-col gap-2">
                  {suggestions.map((suggestion) => (
                    <button
                      key={suggestion}
                      type="button"
                      disabled={isBusy}
                      onClick={() => void askQuestion(suggestion)}
                      className="cursor-pointer rounded-lg border border-[var(--border-default)] bg-[var(--bg-canvas)] px-3 py-2 text-left text-xs text-[var(--text-primary)] transition-[border-color,background-color] duration-150 hover:border-[var(--accent)] hover:bg-[var(--accent-soft)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] disabled:opacity-50"
                    >
                      {suggestion}
                    </button>
                  ))}
                </div>
              </div>
            ) : null}
          </div>
        ) : (
          messages.map((msg) => {
            if (msg.role === 'user') {
              return (
                <div key={msg.id} className="flex justify-end">
                  <div className="max-w-[85%] rounded-lg bg-[var(--accent)] px-3.5 py-2 text-xs leading-relaxed text-white">
                    {msg.content}
                  </div>
                </div>
              );
            }

            const isPending =
              msg.status === 'planning' ||
              msg.status === 'executing' ||
              msg.status === 'retrying';

            const statusLabel =
              msg.status === 'planning'
                ? t.ai.statusPlanning
                : msg.status === 'executing'
                  ? t.ai.statusExecuting
                  : t.ai.statusRetrying;

            const isPinned = msg.resultCard
              ? pinnedCards.some((card) => card.id === msg.resultCard?.id)
              : false;

            return (
              <motion.div
                key={msg.id}
                initial={prefersReduced ? false : { opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                className="space-y-2.5"
              >
                {isPending ? (
                  <div
                    role="status"
                    aria-live="polite"
                    className="inline-flex items-center gap-2 rounded-lg border border-[var(--border-default)] bg-[var(--bg-canvas)] px-3 py-2 text-xs text-[var(--text-secondary)]"
                  >
                    <Loader2 className="h-3.5 w-3.5 animate-spin text-[var(--accent)]" aria-hidden="true" />
                    <span>{statusLabel}</span>
                  </div>
                ) : null}

                {msg.status === 'error' ? (
                  <div
                    role="alert"
                    className="rounded-lg border border-[var(--danger)]/30 bg-[var(--danger-soft)] px-3 py-2.5 text-xs text-[var(--danger)]"
                  >
                    <div className="flex items-start gap-2">
                      <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <div className="min-w-0 space-y-1">
                        <p className="leading-relaxed">{msg.content}</p>
                        {msg.errorMessage && msg.errorMessage !== msg.content ? (
                          <p className="font-mono-tabular break-words text-[11px] opacity-80">
                            {msg.errorMessage}
                          </p>
                        ) : null}
                      </div>
                    </div>
                  </div>
                ) : null}

                {msg.status === 'done' && msg.isOutOfScope ? (
                  <div className="space-y-1.5 rounded-lg border border-[var(--border-default)] bg-[var(--bg-canvas)] px-3 py-2.5 text-xs text-[var(--text-secondary)]">
                    <Badge variant="warning">{t.ai.outOfScopeBadge}</Badge>
                    <p className="leading-relaxed">{msg.content}</p>
                  </div>
                ) : null}

                {msg.status === 'done' && msg.resultCard ? (
                  <div className="overflow-hidden rounded-lg border border-[var(--border-default)] bg-[var(--bg-canvas)]">
                    <div className="border-b border-[var(--border-default)] bg-[var(--bg-surface)] px-3 py-2">
                      <div className="text-xs font-semibold text-[var(--text-primary)]">
                        {msg.resultCard.title}
                      </div>
                    </div>

                    <div className="p-3">
                      <ChartErrorBoundary
                        title={t.dashboard.chartErrorTitle}
                        description={t.dashboard.chartErrorDesc}
                        retryLabel={t.common.retry}
                      >
                        <ChartRenderer
                          chartType={msg.resultCard.chartType}
                          rows={msg.resultCard.rows}
                          xKey={msg.resultCard.xKey}
                          yKeys={msg.resultCard.yKeys}
                          locale={locale}
                          currencyHint={msg.resultCard.currencyHint}
                          isPercentage={msg.resultCard.isPercentage}
                          isRating={msg.resultCard.isRating}
                          height={200}
                        />
                      </ChartErrorBoundary>

                      {msg.content ? (
                        <p className="mt-2.5 text-xs leading-relaxed text-[var(--text-secondary)]">
                          {msg.content}
                        </p>
                      ) : null}
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5 border-t border-[var(--border-default)] bg-[var(--bg-surface)] px-2.5 py-2">
                      <Button
                        variant={isPinned ? 'secondary' : 'primary'}
                        size="sm"
                        disabled={isPinned}
                        onClick={() => msg.resultCard && handlePin(msg.resultCard)}
                        className="h-7 px-2.5 text-[11px]"
                      >
                        <Pin className="h-3 w-3" aria-hidden="true" />
                        <span>{isPinned ? t.ai.pinned : t.ai.pinToDashboard}</span>
                      </Button>

                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => msg.resultCard && setInspectCard(msg.resultCard)}
                        className="h-7 px-2.5 text-[11px]"
                      >
                        <Code2 className="h-3 w-3" aria-hidden="true" />
                        <span>{t.dashboard.inspectSql}</span>
                      </Button>

                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() =>
                          msg.resultCard && handleCopySql(msg.id, msg.resultCard.sql)
                        }
                        className="h-7 px-2 text-[11px]"
                      >
                        {copiedId === msg.id ? (
                          <Check className="h-3 w-3 text-[var(--accent)]" aria-hidden="true" />
                        ) : (
                          <Copy className="h-3 w-3" aria-hidden="true" />
                        )}
                        <span>{copiedId === msg.id ? t.common.copied : t.dashboard.copySql}</span>
                      </Button>

                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => msg.resultCard && handleDownloadCsv(msg.resultCard)}
                        className="h-7 px-2 text-[11px]"
                      >
                        <Download className="h-3 w-3" aria-hidden="true" />
                        <span>CSV</span>
                      </Button>
                    </div>
                  </div>
                ) : null}
              </motion.div>
            );
          })
        )}
        <div ref={scrollEndRef} />
      </div>

      <form
        onSubmit={handleSubmit}
        className="shrink-0 border-t border-[var(--border-default)] bg-[var(--bg-subtle)]/50 p-3"
      >
        <div className="flex items-end gap-2">
          <textarea
            ref={composerRef}
            value={draft}
            maxLength={300}
            rows={2}
            disabled={isBusy}
            placeholder={t.ai.inputPlaceholder}
            aria-label={t.ai.inputPlaceholder}
            onChange={(event) => setDraft(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter' && !event.shiftKey) {
                event.preventDefault();
                if (draft.trim() && !isBusy) {
                  const text = draft;
                  setDraft('');
                  void askQuestion(text);
                }
              }
            }}
            className="flex-1 resize-none rounded-md border border-[var(--border-default)] bg-[var(--bg-canvas)] px-3 py-2 text-xs leading-relaxed text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] disabled:opacity-50"
          />
          <Button
            type="submit"
            variant="primary"
            size="icon"
            disabled={isBusy || !draft.trim()}
            aria-label={t.ai.send}
            className="h-9 w-9 shrink-0"
          >
            {isBusy ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            ) : (
              <Send className="h-4 w-4" aria-hidden="true" />
            )}
          </Button>
        </div>
        <div className="mt-1.5 flex items-center justify-between text-[10px] text-[var(--text-muted)]">
          <span className="inline-flex items-center gap-1.5">
            <span>Enter ↵</span>
            <span aria-hidden="true">·</span>
            <kbd className="rounded border border-[var(--border-default)] bg-[var(--bg-subtle)] px-1 py-0.2 font-mono text-[9px] text-[var(--text-secondary)]">
              Ctrl K
            </kbd>
          </span>
          <span className="font-mono-tabular">{draft.length}/300</span>
        </div>
      </form>

      <SqlInspectModal
        card={inspectCard}
        locale={locale}
        onClose={() => setInspectCard(null)}
      />
    </aside>
  );
}

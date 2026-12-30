'use client';

import * as React from 'react';
import { runQuery } from '@/features/dataset-engine/duckdb-client';
import {
  MAX_INSIGHT_ROWS,
  type ChatMessage,
  type ChartType,
  type DashboardCard,
  type DatasetSession,
} from '@/features/dataset-engine/types';
import { getTranslations, type Locale } from '@/lib/i18n';
import { useQueryLensStore } from '@/lib/store';
import { readByokKey } from './byok-storage';
import { validateAndNormalizeSql } from './sql-guard';

const MAX_SQL_RETRIES = 2;

interface PlanApiResponse {
  suggestions?: string[];
  isOutOfScope?: boolean;
  refusalMessage?: string;
  sql?: string;
  chartType?: ChartType;
  title?: string;
  xKey?: string;
  yKeys?: string[];
  rationale?: string;
  quotaRemaining?: number | null;
  error?: string;
  message?: string;
  reason?: string;
}

interface InsightApiResponse {
  insight?: string;
  quotaRemaining?: number | null;
  error?: string;
  message?: string;
}

function buildFallbackSuggestions(session: DatasetSession, locale: Locale): string[] {
  const numCol =
    session.columns.find((c) => /revenue|sales|booking_value|value|amount/i.test(c.sqlName)) ??
    session.columns.find((c) => c.inferredType === 'number');
  const catCol = session.columns.find((c) => c.inferredType === 'category');
  const dateCol = session.columns.find((c) => c.inferredType === 'date');
  const secondCat = session.columns.filter((c) => c.inferredType === 'category')[1];

  const isId = locale === 'id';
  const list: string[] = [];

  if (numCol && catCol) {
    list.push(
      isId
        ? `${catCol.originalName} mana dengan total ${numCol.originalName} tertinggi?`
        : `Which ${catCol.originalName} drives the highest ${numCol.originalName}?`,
    );
  }
  if (numCol && dateCol) {
    list.push(
      isId
        ? `Bagaimana tren bulanan ${numCol.originalName}?`
        : `Show the monthly trend for ${numCol.originalName}.`,
    );
  }
  if (secondCat && numCol) {
    list.push(
      isId
        ? `Bandingkan ${numCol.originalName} berdasarkan ${secondCat.originalName}.`
        : `Compare ${numCol.originalName} across ${secondCat.originalName}.`,
    );
  }
  list.push(
    isId
      ? `Berapa rata-rata dan distribusi ringkas dataset ini?`
      : `Summarize the top 5 segments by record count.`,
  );
  return list.slice(0, 4);
}

function buildAuthHeaders(): HeadersInit {
  const headers: Record<string, string> = {
    'content-type': 'application/json',
  };
  const key = readByokKey();
  if (key) {
    headers['x-gemini-api-key'] = key;
  }
  return headers;
}

function sanitizeHistory(messages: ChatMessage[]) {
  return messages
    .filter((m) => m.status === 'done' && !m.isOutOfScope)
    .slice(-6)
    .map((m) => ({
      role: m.role,
      content: m.content.slice(0, 380),
    }));
}

export function useAiAnalyst(session: DatasetSession | null) {
  const locale = useQueryLensStore((s) => s.locale);
  const messages = useQueryLensStore((s) => s.messages);
  const addMessage = useQueryLensStore((s) => s.addMessage);
  const updateMessage = useQueryLensStore((s) => s.updateMessage);
  const setSuggestions = useQueryLensStore((s) => s.setSuggestions);
  const setQuotaRemaining = useQueryLensStore((s) => s.setQuotaRemaining);
  const openByokModal = useQueryLensStore((s) => s.openByokModal);
  const setAiActiveStatus = useQueryLensStore((s) => s.setAiActiveStatus);
  const triggerPetEvent = useQueryLensStore((s) => s.triggerPetEvent);

  const [isBusy, setIsBusy] = React.useState(false);

  // Load schema-aware suggested questions once per session / locale
  const sessionId = session?.id;
  const sessionRef = React.useRef<DatasetSession | null>(session);
  sessionRef.current = session;

  React.useEffect(() => {
    const activeSession = sessionRef.current;
    if (!activeSession || !sessionId) return;
    let active = true;
    const fallbacks = buildFallbackSuggestions(activeSession, locale);
    setSuggestions(fallbacks);

    fetch('/api/ai/plan', {
      method: 'POST',
      headers: buildAuthHeaders(),
      body: JSON.stringify({
        mode: 'suggest',
        schema: activeSession.columns,
        rowCount: activeSession.rowCount,
        locale,
      }),
    })
      .then(async (res) => {
        if (!active) return;
        const data = (await res.json()) as PlanApiResponse;
        if (typeof data.quotaRemaining === 'number') {
          setQuotaRemaining(data.quotaRemaining);
        }
        if (res.ok && data.suggestions && data.suggestions.length > 0) {
          setSuggestions(data.suggestions);
        }
      })
      .catch(() => {
        // Keep deterministic schema-derived starter suggestions
      });

    return () => {
      active = false;
    };
  }, [sessionId, locale, setQuotaRemaining, setSuggestions]);

  const askQuestion = React.useCallback(
    async (rawQuestion: string) => {
      if (!session || isBusy) return;
      const question = rawQuestion.trim().slice(0, 300);
      if (!question) return;

      const t = getTranslations(locale);
      const userMsgId = `u-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      const assistantMsgId = `a-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      const historySnapshot = sanitizeHistory(messages);

      addMessage({
        id: userMsgId,
        role: 'user',
        content: question,
        status: 'done',
        timestamp: new Date().toISOString(),
      });

      addMessage({
        id: assistantMsgId,
        role: 'assistant',
        content: '',
        status: 'planning',
        timestamp: new Date().toISOString(),
      });

      setIsBusy(true);
      setAiActiveStatus('planning');
      try {
        let previousError: string | undefined;
        let failedSql: string | undefined;
        let finalPlan: PlanApiResponse | null = null;
        let finalSql = '';
        let queryRows: DashboardCard['rows'] = [];

        for (let attempt = 0; attempt <= MAX_SQL_RETRIES; attempt += 1) {
          const nextStatus = attempt === 0 ? 'planning' : 'retrying';
          setAiActiveStatus(nextStatus);
          updateMessage(assistantMsgId, {
            status: nextStatus,
          });

          const planRes = await fetch('/api/ai/plan', {
            method: 'POST',
            headers: buildAuthHeaders(),
            body: JSON.stringify({
              mode: 'query',
              schema: session.columns,
              rowCount: session.rowCount,
              locale,
              question,
              previousError,
              failedSql,
              history: historySnapshot,
            }),
          });

          const planData = (await planRes.json()) as PlanApiResponse;
          if (typeof planData.quotaRemaining === 'number') {
            setQuotaRemaining(planData.quotaRemaining);
          }

          if (planRes.status === 429) {
            openByokModal('rate_limited');
            triggerPetEvent('oops', t.byok.limitReachedTitle);
            updateMessage(assistantMsgId, {
              status: 'error',
              content: t.byok.limitReachedDesc,
              errorMessage: t.byok.limitReachedTitle,
            });
            return;
          }

          if (planRes.status === 503 && planData.error === 'API_KEY_MISSING') {
            openByokModal('missing_key');
            triggerPetEvent('oops', t.byok.missingKeyTitle);
            updateMessage(assistantMsgId, {
              status: 'error',
              content: t.byok.missingKeyDesc,
              errorMessage: t.byok.missingKeyTitle,
            });
            return;
          }

          if (planRes.status === 422 && planData.error === 'SQL_REJECTED') {
            previousError = planData.reason ?? planData.message;
            failedSql = 'rejected_by_guard';
            if (attempt < MAX_SQL_RETRIES) continue;
            updateMessage(assistantMsgId, {
              status: 'error',
              content: planData.message ?? t.ai.genericError,
              errorMessage: planData.reason,
            });
            return;
          }

          if (!planRes.ok) {
            updateMessage(assistantMsgId, {
              status: 'error',
              content: planData.message ?? t.ai.genericError,
              errorMessage: planData.error,
            });
            return;
          }

          if (planData.isOutOfScope) {
            updateMessage(assistantMsgId, {
              status: 'done',
              isOutOfScope: true,
              content: planData.refusalMessage ?? t.ai.genericError,
            });
            return;
          }

          if (!planData.sql) {
            throw new Error('Missing SQL query from planner.');
          }

          const guard = validateAndNormalizeSql(planData.sql);
          if (!guard.ok) {
            previousError = guard.reason;
            failedSql = planData.sql;
            if (attempt < MAX_SQL_RETRIES) continue;
            updateMessage(assistantMsgId, {
              status: 'error',
              content: t.ai.genericError,
              errorMessage: guard.reason,
            });
            return;
          }

          setAiActiveStatus('executing');
          updateMessage(assistantMsgId, { status: 'executing', sql: guard.sql });
          try {
            const result = await runQuery(guard.sql);
            finalPlan = planData;
            finalSql = guard.sql;
            queryRows = result.rows;
            break;
          } catch (execError) {
            previousError = execError instanceof Error ? execError.message : 'DuckDB query error';
            failedSql = guard.sql;
            if (attempt === MAX_SQL_RETRIES) {
              triggerPetEvent('oops', t.pet.moodError);
              updateMessage(assistantMsgId, {
                status: 'error',
                sql: guard.sql,
                content: t.ai.genericError,
                errorMessage: previousError,
              });
              return;
            }
          }
        }

        if (!finalPlan || !finalSql) {
          updateMessage(assistantMsgId, {
            status: 'error',
            content: t.ai.genericError,
          });
          return;
        }

        // Request grounded narrative insight using ONLY max 20 aggregated rows
        let insightText = '';
        try {
          const insightRes = await fetch('/api/ai/insight', {
            method: 'POST',
            headers: buildAuthHeaders(),
            body: JSON.stringify({
              question,
              sql: finalSql,
              rows: queryRows.slice(0, MAX_INSIGHT_ROWS),
              locale,
            }),
          });
          if (insightRes.ok) {
            const insightData = (await insightRes.json()) as InsightApiResponse;
            insightText = insightData.insight ?? '';
            if (typeof insightData.quotaRemaining === 'number') {
              setQuotaRemaining(insightData.quotaRemaining);
            }
          }
        } catch {
          // Visualization remains usable even if narrative call fails
        }

        const firstRowKeys = queryRows[0] ? Object.keys(queryRows[0]) : [];
        const resolvedX =
          finalPlan.xKey && firstRowKeys.includes(finalPlan.xKey)
            ? finalPlan.xKey
            : (firstRowKeys[0] ?? 'label');
        const resolvedY =
          finalPlan.yKeys && finalPlan.yKeys.some((k) => firstRowKeys.includes(k))
            ? finalPlan.yKeys.filter((k) => firstRowKeys.includes(k))
            : firstRowKeys.filter((k) => k !== resolvedX);

        const resolvedYKeys = resolvedY.length > 0 ? resolvedY : [resolvedX];
        const metricHintText = `${resolvedYKeys.join(' ')} ${finalPlan.title ?? ''}`.toLowerCase();
        const isPct = /(pct|percent|persen|discount|diskon|rate|ratio|rasio|margin)/.test(
          metricHintText,
        );
        const isRating = /(rating|score|skor|review|ulasan|nps|csat)/.test(metricHintText);
        const isCountOnly =
          /\b(count|jumlah|total_rows|record_count|orders|bookings|transaksi|qty|units|nights|guests)\b/.test(
            metricHintText,
          ) &&
          !/(revenue|pendapatan|sales|penjualan|price|harga|cogs|hpp|profit|laba|adr|value|nilai|amount|idr|usd|gmv|omzet)/.test(
            metricHintText,
          );
        const isCurrency =
          !isPct &&
          !isRating &&
          !isCountOnly &&
          /(revenue|pendapatan|sales|penjualan|price|harga|cogs|hpp|profit|laba|adr|booking_value|value|nilai|amount|cost|biaya|fee|gmv|omzet|idr|usd)/.test(
            metricHintText,
          );

        const resultCard: DashboardCard = {
          id: `ai-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          source: 'pinned_ai',
          title: finalPlan.title ?? question,
          chartType:
            finalPlan.chartType ??
            (queryRows.length === 1 && firstRowKeys.length === 1 ? 'kpi' : 'bar'),
          sql: finalSql,
          xKey: resolvedX,
          yKeys: resolvedYKeys,
          rows: queryRows,
          insight: insightText || finalPlan.rationale,
          currencyHint: isCurrency ? session.currencyHint : null,
          isPercentage: isPct,
          isRating,
          order: 100,
        };

        updateMessage(assistantMsgId, {
          status: 'done',
          content: insightText || finalPlan.rationale || finalPlan.title || question,
          sql: finalSql,
          resultCard,
        });
      } catch {
        triggerPetEvent('oops', t.pet.moodError);
        updateMessage(assistantMsgId, {
          status: 'error',
          content: t.ai.genericError,
        });
      } finally {
        setAiActiveStatus('idle');
        setIsBusy(false);
      }
    },
    [
      session,
      isBusy,
      locale,
      messages,
      addMessage,
      updateMessage,
      setQuotaRemaining,
      openByokModal,
      setAiActiveStatus,
      triggerPetEvent,
    ],
  );

  return { isBusy, askQuestion };
}

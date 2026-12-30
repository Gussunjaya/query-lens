import { z } from 'zod';
import {
  MAX_COLUMNS,
  MAX_INSIGHT_ROWS,
  MAX_SAMPLE_VALUES,
} from '@/features/dataset-engine/types';

export const LocaleSchema = z.enum(['en', 'id']);
export const ChartTypeSchema = z.enum(['kpi', 'bar', 'line', 'area', 'pie', 'table']);

export const ColumnSchemaInput = z.object({
  originalName: z.string().min(1).max(160),
  sqlName: z
    .string()
    .min(1)
    .max(64)
    .regex(/^[a-zA-Z_][a-zA-Z0-9_]*$/),
  inferredType: z.enum(['number', 'date', 'category', 'text']),
  nullCount: z.number().int().min(0),
  uniqueCount: z.number().int().min(0),
  min: z.union([z.string().max(120), z.number(), z.null()]),
  max: z.union([z.string().max(120), z.number(), z.null()]),
  sampleValues: z.array(z.string().max(120)).max(MAX_SAMPLE_VALUES),
});

export const HistoryTurnSchema = z.object({
  role: z.enum(['user', 'assistant']),
  content: z.string().min(1).max(400),
});

export const PlanRequestSchema = z
  .object({
    mode: z.enum(['suggest', 'query']),
    schema: z.array(ColumnSchemaInput).min(1).max(MAX_COLUMNS),
    rowCount: z.number().int().min(1).max(150_000),
    locale: LocaleSchema,
    question: z.string().trim().min(1).max(300).optional(),
    previousError: z.string().max(500).optional(),
    failedSql: z.string().max(1500).optional(),
    history: z.array(HistoryTurnSchema).max(6).optional(),
  })
  .superRefine((data, ctx) => {
    if (data.mode === 'query' && !data.question) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['question'],
        message: 'Question is required when mode is query.',
      });
    }
  });

export const SuggestResponseSchema = z.object({
  suggestions: z.array(z.string().min(3).max(180)).min(1).max(4),
});

export const QueryPlanResponseSchema = z.object({
  isOutOfScope: z.boolean(),
  refusalMessage: z.string().max(400).optional(),
  sql: z.string().max(1500).optional(),
  chartType: ChartTypeSchema.optional(),
  title: z.string().max(140).optional(),
  xKey: z.string().max(80).optional(),
  yKeys: z.array(z.string().max(80)).max(5).optional(),
  rationale: z.string().max(300).optional(),
});

export const InsightRequestSchema = z.object({
  question: z.string().trim().min(1).max(300),
  sql: z.string().trim().min(1).max(1500),
  rows: z.array(z.record(z.string(), z.unknown())).max(MAX_INSIGHT_ROWS),
  locale: LocaleSchema,
});

export const InsightResponseSchema = z.object({
  insight: z.string().min(1).max(800),
});

export type PlanRequest = z.infer<typeof PlanRequestSchema>;
export type SuggestResponse = z.infer<typeof SuggestResponseSchema>;
export type QueryPlanResponse = z.infer<typeof QueryPlanResponseSchema>;
export type InsightRequest = z.infer<typeof InsightRequestSchema>;
export type InsightResponse = z.infer<typeof InsightResponseSchema>;

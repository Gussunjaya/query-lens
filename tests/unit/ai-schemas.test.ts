import { describe, expect, it } from 'vitest';
import {
  InsightRequestSchema,
  PlanRequestSchema,
  QueryPlanResponseSchema,
} from '@/features/ai-analyst/schemas';

const baseCol = {
  originalName: 'Total Revenue (IDR)',
  sqlName: 'total_revenue_idr',
  inferredType: 'number' as const,
  nullCount: 0,
  uniqueCount: 120,
  min: 10000,
  max: 500000,
  sampleValues: ['45000', '120000'],
};

describe('AI Zod schemas', () => {
  it('accepts valid suggest and query plan requests', () => {
    expect(
      PlanRequestSchema.safeParse({
        mode: 'suggest',
        schema: [baseCol],
        rowCount: 320,
        locale: 'en',
      }).success,
    ).toBe(true);

    expect(
      PlanRequestSchema.safeParse({
        mode: 'query',
        schema: [baseCol],
        rowCount: 320,
        locale: 'id',
        question: 'Berapa total pendapatan?',
      }).success,
    ).toBe(true);
  });

  it('rejects oversized questions, columns, samples, and history', () => {
    expect(
      PlanRequestSchema.safeParse({
        mode: 'query',
        schema: [baseCol],
        rowCount: 320,
        locale: 'en',
        question: 'a'.repeat(301),
      }).success,
    ).toBe(false);

    expect(
      PlanRequestSchema.safeParse({
        mode: 'suggest',
        schema: [{ ...baseCol, sampleValues: ['1', '2', '3', '4', '5', '6'] }],
        rowCount: 320,
        locale: 'en',
      }).success,
    ).toBe(false);

    expect(
      PlanRequestSchema.safeParse({
        mode: 'suggest',
        schema: Array.from({ length: 101 }, (_, i) => ({
          ...baseCol,
          sqlName: `col_${i}`,
        })),
        rowCount: 320,
        locale: 'en',
      }).success,
    ).toBe(false);

    expect(
      PlanRequestSchema.safeParse({
        mode: 'query',
        schema: [baseCol],
        rowCount: 320,
        locale: 'en',
        question: 'Top sales?',
        history: Array.from({ length: 7 }, () => ({ role: 'user', content: 'hi' })),
      }).success,
    ).toBe(false);
  });

  it('enforces max 20 rows on insight endpoint', () => {
    const valid = InsightRequestSchema.safeParse({
      question: 'Top branch?',
      sql: 'SELECT 1 FROM active_dataset',
      rows: Array.from({ length: 20 }, (_, i) => ({ branch: `B${i}`, rev: i })),
      locale: 'en',
    });
    expect(valid.success).toBe(true);

    const tooMany = InsightRequestSchema.safeParse({
      question: 'Top branch?',
      sql: 'SELECT 1 FROM active_dataset',
      rows: Array.from({ length: 21 }, (_, i) => ({ branch: `B${i}`, rev: i })),
      locale: 'en',
    });
    expect(tooMany.success).toBe(false);
  });

  it('validates structured query plan response', () => {
    expect(
      QueryPlanResponseSchema.safeParse({
        isOutOfScope: true,
        refusalMessage: 'I can only analyze the loaded dataset.',
      }).success,
    ).toBe(true);
  });
});

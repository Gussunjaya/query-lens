import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { validateAndNormalizeSql } from '@/features/ai-analyst/sql-guard';
import { cleanDatasetMatrix } from '@/features/dataset-engine/auto-clean';
import { buildAutoDashboardSpecs } from '@/features/dataset-engine/auto-dashboard';
import { parseCsvToMatrix } from '@/features/dataset-engine/csv-parser';
import type { ColumnSchema } from '@/features/dataset-engine/types';

const SAMPLE_FILES = ['cafe-retail-id.csv', 'ecommerce-global.csv', 'bali-tourism-ops.csv'];

describe('buildAutoDashboardSpecs on all 3 demo datasets', () => {
  for (const fileName of SAMPLE_FILES) {
    it(`generates valid KPI and chart SQL for ${fileName}`, () => {
      const text = readFileSync(join(process.cwd(), 'public', 'samples', fileName), 'utf8');
      const cleaned = cleanDatasetMatrix(parseCsvToMatrix(text));
      const schema: ColumnSchema[] = cleaned.columns.map((col, idx) => {
        const vals = cleaned.rows.map((r) => r[idx]).filter((v) => v !== null);
        const uniqueCount = new Set(vals.map(String)).size;
        return {
          originalName: col.originalName,
          sqlName: col.sqlName,
          inferredType: col.inferredType,
          nullCount: col.nullCount,
          uniqueCount,
          min: null,
          max: null,
          sampleValues: vals.slice(0, 5).map(String),
        };
      });

      const specs = buildAutoDashboardSpecs(schema, cleaned.currencyHint, 'en');
      const kpis = specs.filter((s) => s.source === 'auto_kpi');
      const charts = specs.filter((s) => s.source === 'auto_chart');

      expect(kpis.length).toBeGreaterThanOrEqual(3);
      expect(charts.length).toBeGreaterThanOrEqual(2);
      expect(charts.length).toBeLessThanOrEqual(3);

      for (const spec of specs) {
        const guard = validateAndNormalizeSql(spec.sql);
        expect(guard.ok, `SQL failed guard for ${fileName} (${spec.id}): ${spec.sql}`).toBe(true);
      }
    });
  }
});

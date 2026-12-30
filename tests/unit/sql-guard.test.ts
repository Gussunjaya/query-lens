import { describe, expect, it } from 'vitest';
import { validateAndNormalizeSql } from '@/features/ai-analyst/sql-guard';

describe('validateAndNormalizeSql', () => {
  it('allows valid SELECT and WITH ... SELECT queries and appends LIMIT 500', () => {
    const res1 = validateAndNormalizeSql(
      'SELECT city, SUM(total_revenue_idr) AS rev FROM active_dataset GROUP BY city ORDER BY rev DESC',
    );
    expect(res1.ok).toBe(true);
    if (res1.ok) {
      expect(res1.sql).toMatch(/LIMIT 500$/);
    }

    const res2 = validateAndNormalizeSql(
      "WITH monthly AS (SELECT strftime(CAST(order_date AS DATE), '%Y-%m') AS m, SUM(total_revenue_idr) AS rev FROM active_dataset GROUP BY m) SELECT * FROM monthly ORDER BY m ASC LIMIT 12",
    );
    expect(res2.ok).toBe(true);
    if (res2.ok) {
      expect(res2.sql).toContain('LIMIT 12');
    }
  });

  it('allows keywords inside string literals like drop-off', () => {
    const res = validateAndNormalizeSql(
      "SELECT COUNT(*) AS cnt FROM active_dataset WHERE status = 'drop-off'",
    );
    expect(res.ok).toBe(true);
  });

  it('allows EXTRACT(MONTH FROM date_col) syntax', () => {
    const res = validateAndNormalizeSql(
      'SELECT EXTRACT(MONTH FROM order_date) AS m, COUNT(*) AS cnt FROM active_dataset GROUP BY m',
    );
    expect(res.ok).toBe(true);
  });

  it('clamps explicit LIMIT > 500 down to 500', () => {
    const res = validateAndNormalizeSql('SELECT * FROM active_dataset LIMIT 9999');
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.sql).toMatch(/LIMIT 500$/);
    }
  });

  it('blocks destructive, multi-statement, comment, system, and unauthorized queries', () => {
    const blocked = [
      'DROP TABLE active_dataset',
      'DELETE FROM active_dataset',
      'UPDATE active_dataset SET qty = 0',
      'INSERT INTO active_dataset VALUES (1)',
      'SELECT * FROM active_dataset; DROP TABLE active_dataset',
      'SELECT * FROM active_dataset /* comment */',
      "COPY active_dataset TO '/tmp/out.csv'",
      "ATTACH '/tmp/x.db' AS x",
      'PRAGMA table_info(active_dataset)',
      "SELECT * FROM read_csv('https://evil.com/data.csv')",
      'LOAD httpfs',
      'SELECT * FROM other_table',
      'SELECT * FROM duckdb_secrets()',
      'WITH bad AS (DELETE FROM active_dataset) SELECT * FROM bad',
    ];

    for (const sql of blocked) {
      const res = validateAndNormalizeSql(sql);
      expect(res.ok, `Expected blocked: ${sql}`).toBe(false);
    }
  });
});

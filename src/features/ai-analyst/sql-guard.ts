import { DATASET_TABLE_NAME, MAX_QUERY_ROWS } from '@/features/dataset-engine/types';

export type SqlGuardResult = { ok: true; sql: string } | { ok: false; reason: string };

const FORBIDDEN_KEYWORDS = [
  'drop',
  'delete',
  'insert',
  'update',
  'alter',
  'create',
  'attach',
  'detach',
  'copy',
  'export',
  'import',
  'pragma',
  'call',
  'load',
  'install',
  'replace',
  'truncate',
  'merge',
  'grant',
  'revoke',
  'set',
  'reset',
  'execute',
  'prepare',
  'vacuum',
  'checkpoint',
  'read_csv',
  'read_csv_auto',
  'read_parquet',
  'read_json',
  'read_json_auto',
  'read_text',
  'read_blob',
  'glob',
  'httpfs',
  'duckdb_settings',
  'duckdb_secrets',
  'duckdb_databases',
  'duckdb_tables',
  'duckdb_columns',
  'getenv',
  'current_setting',
  'system',
  'shell',
];

const FORBIDDEN_KEYWORD_RE = new RegExp(`\\b(${FORBIDDEN_KEYWORDS.join('|')})\\b`, 'i');

interface StrippedSql {
  sanitized: string;
  hasBlockComment: boolean;
  hasUnclosedString: boolean;
}

/**
 * Replaces single-quoted string literals with empty '' placeholders and
 * removes -- line comments outside quotes while preserving structure.
 * Double-quoted identifiers keep their identifier text for relation checks.
 */
function stripStringLiteralsAndComments(input: string): StrippedSql {
  let out = '';
  let i = 0;
  let hasBlockComment = false;
  let inSingle = false;
  let inDouble = false;

  while (i < input.length) {
    const ch = input[i]!;
    const next = input[i + 1];

    if (inSingle) {
      if (ch === "'" && next === "'") {
        i += 2;
        continue;
      }
      if (ch === "'") {
        inSingle = false;
        out += "''";
      }
      i += 1;
      continue;
    }

    if (inDouble) {
      if (ch === '"' && next === '"') {
        out += '"';
        i += 2;
        continue;
      }
      if (ch === '"') {
        inDouble = false;
      }
      out += ch;
      i += 1;
      continue;
    }

    if (ch === '/' && next === '*') {
      hasBlockComment = true;
      break;
    }

    if (ch === '-' && next === '-') {
      while (i < input.length && input[i] !== '\n') {
        i += 1;
      }
      out += ' ';
      continue;
    }

    if (ch === "'") {
      inSingle = true;
      i += 1;
      continue;
    }

    if (ch === '"') {
      inDouble = true;
      out += ch;
      i += 1;
      continue;
    }

    out += ch;
    i += 1;
  }

  return {
    sanitized: out,
    hasBlockComment,
    hasUnclosedString: inSingle || inDouble,
  };
}

function extractCteNames(sanitizedSql: string): Set<string> {
  const ctes = new Set<string>();
  const trimmed = sanitizedSql.trim();
  if (!/^with\b/i.test(trimmed)) return ctes;

  // Match initial WITH [RECURSIVE] cte_name AS ( and subsequent , cte_name AS (
  const withRegex = /(?:^with(?:\s+recursive)?|,)\s*"?([a-zA-Z_][a-zA-Z0-9_]*)"?(?:\s*\([^)]*\))?\s+as\s*\(/gi;
  let match: RegExpExecArray | null;
  while ((match = withRegex.exec(trimmed)) !== null) {
    if (match[1]) {
      ctes.add(match[1].toLowerCase());
    }
  }
  return ctes;
}

function extractReferencedRelations(sanitizedSql: string): string[] {
  const relations: string[] = [];
  // Ignore EXTRACT(... FROM expr) and SUBSTRING(... FROM ...) by checking FROM not preceded by extract/trim/substring args
  const relationRe = /\b(?:from|join)\s+(?!\()("?[a-zA-Z_][a-zA-Z0-9_.]*"?)/gi;
  let match: RegExpExecArray | null;

  while ((match = relationRe.exec(sanitizedSql)) !== null) {
    const rawTarget = match[1];
    if (!rawTarget) continue;
    const prefix = sanitizedSql.slice(Math.max(0, match.index - 40), match.index);
    // Skip SQL EXTRACT(MONTH FROM order_date) or TRIM(... FROM col)
    if (/\bextract\s*\([^)]*$/i.test(prefix) || /\btrim\s*\([^)]*$/i.test(prefix) || /\bsubstring\s*\([^)]*$/i.test(prefix)) {
      continue;
    }
    const clean = rawTarget.replace(/^"|"$/g, '').toLowerCase();
    relations.push(clean);
  }
  return relations;
}

function enforceTopLevelLimit(rawSql: string, sanitizedSql: string): string {
  // Strip single trailing semicolon already disallowed upstream; work on trimmed raw SQL.
  const trimmedRaw = rawSql.trim();
  // Find top-level LIMIT (depth 0 parentheses) in sanitized SQL
  let depth = 0;
  let lastTopLevelLimitStart = -1;
  let lastTopLevelLimitEnd = -1;

  for (let i = 0; i < sanitizedSql.length; i += 1) {
    const ch = sanitizedSql[i];
    if (ch === '(') depth += 1;
    else if (ch === ')') depth = Math.max(0, depth - 1);
    else if (depth === 0) {
      const slice = sanitizedSql.slice(i);
      const limitMatch = /^limit\s+(\d+)\b/i.exec(slice);
      if (limitMatch && (i === 0 || !/[a-zA-Z0-9_]/.test(sanitizedSql[i - 1]!))) {
        lastTopLevelLimitStart = i;
        lastTopLevelLimitEnd = i + limitMatch[0].length;
        i += limitMatch[0].length - 1;
      }
    }
  }

  if (lastTopLevelLimitStart === -1) {
    return `${trimmedRaw} LIMIT ${MAX_QUERY_ROWS}`;
  }

  const limitClause = sanitizedSql.slice(lastTopLevelLimitStart, lastTopLevelLimitEnd);
  const numMatch = /(\d+)/.exec(limitClause);
  const parsedLimit = numMatch ? Number(numMatch[1]) : MAX_QUERY_ROWS;
  if (parsedLimit > MAX_QUERY_ROWS) {
    // Clamp numeric limit in raw SQL at the matching final top-level LIMIT occurrence
    return trimmedRaw.replace(
      /\blimit\s+\d+\b(?=(?:[^'"]|'[^']*'|"[^"]*")*$)/i,
      `LIMIT ${MAX_QUERY_ROWS}`,
    );
  }

  return trimmedRaw;
}

export function validateAndNormalizeSql(rawSql: string): SqlGuardResult {
  if (!rawSql || typeof rawSql !== 'string') {
    return { ok: false, reason: 'SQL query is empty.' };
  }

  // Strip a single trailing semicolon so benign LLM output passes, while still blocking multi-statement SQL
  const trimmed = rawSql.trim().replace(/;\s*$/, '').trim();
  if (!trimmed) {
    return { ok: false, reason: 'SQL query is empty.' };
  }

  const { sanitized, hasBlockComment, hasUnclosedString } = stripStringLiteralsAndComments(trimmed);

  if (hasBlockComment) {
    return { ok: false, reason: 'Block comments are not allowed in SQL queries.' };
  }
  if (hasUnclosedString) {
    return { ok: false, reason: 'SQL query contains an unclosed string literal or identifier.' };
  }
  if (sanitized.includes(';')) {
    return { ok: false, reason: 'Multiple SQL statements are not allowed.' };
  }

  const sanitizedTrimmed = sanitized.trim();
  if (!/^(select|with)\b/i.test(sanitizedTrimmed)) {
    return { ok: false, reason: 'Only read-only SELECT or WITH ... SELECT queries are allowed.' };
  }

  const forbiddenMatch = FORBIDDEN_KEYWORD_RE.exec(sanitizedTrimmed);
  if (forbiddenMatch) {
    return {
      ok: false,
      reason: `Forbidden SQL keyword or function detected: ${forbiddenMatch[1]?.toUpperCase()}.`,
    };
  }

  // Also block file-path or URL patterns in string literals via function-call check
  if (/\b(https?|ftp|s3|file):\/\//i.test(trimmed)) {
    return { ok: false, reason: 'External URLs and file paths are not allowed inside SQL queries.' };
  }

  const ctes = extractCteNames(sanitizedTrimmed);
  const relations = extractReferencedRelations(sanitizedTrimmed);

  if (relations.length === 0) {
    return { ok: false, reason: `Queries must read from ${DATASET_TABLE_NAME}.` };
  }

  for (const relation of relations) {
    if (relation !== DATASET_TABLE_NAME && !ctes.has(relation)) {
      return {
        ok: false,
        reason: `Disallowed table reference "${relation}". Only "${DATASET_TABLE_NAME}" may be queried.`,
      };
    }
  }

  const normalizedSql = enforceTopLevelLimit(trimmed, sanitizedTrimmed);
  return { ok: true, sql: normalizedSql };
}

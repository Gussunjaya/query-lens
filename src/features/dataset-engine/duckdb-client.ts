'use client';

import { validateAndNormalizeSql } from '@/features/ai-analyst/sql-guard';
import {
  cleanDatasetMatrix,
  DatasetValidationError,
  type CleanedDataset,
} from './auto-clean';
import { matrixToCsv, parseCsvToMatrix } from './csv-parser';
import { getDemoDatasetById } from './demos';
import { normalizeArrowValue } from './normalize';
import {
  DATASET_TABLE_NAME,
  MAX_FILE_SIZE_BYTES,
  MAX_SAMPLE_VALUES,
  type CellValue,
  type ColumnSchema,
  type DatasetSession,
  type DemoDatasetId,
  type QueryResult,
} from './types';

interface DuckDbHandle {
  db: import('@duckdb/duckdb-wasm').AsyncDuckDB;
  conn: import('@duckdb/duckdb-wasm').AsyncDuckDBConnection;
  worker: Worker;
}

let handlePromise: Promise<DuckDbHandle> | null = null;
let currentColumns: ColumnSchema[] = [];

async function initDuckDb(): Promise<DuckDbHandle> {
  const duckdb = await import('@duckdb/duckdb-wasm');
  const origin = window.location.origin;

  const manualBundles: import('@duckdb/duckdb-wasm').DuckDBBundles = {
    mvp: {
      mainModule: `${origin}/duckdb/duckdb-mvp.wasm`,
      mainWorker: `${origin}/duckdb/duckdb-browser-mvp.worker.js`,
    },
    eh: {
      mainModule: `${origin}/duckdb/duckdb-eh.wasm`,
      mainWorker: `${origin}/duckdb/duckdb-browser-eh.worker.js`,
    },
  };

  const bundle = await duckdb.selectBundle(manualBundles);
  if (!bundle.mainWorker) {
    throw new Error('DuckDB-Wasm worker bundle could not be resolved.');
  }

  const worker = new Worker(bundle.mainWorker);
  const logger = new duckdb.ConsoleLogger(duckdb.LogLevel.WARNING);
  const db = new duckdb.AsyncDuckDB(logger, worker);
  await db.instantiate(bundle.mainModule, bundle.pthreadWorker);
  const conn = await db.connect();

  return { db, conn, worker };
}

async function getDuckDb(): Promise<DuckDbHandle> {
  if (!handlePromise) {
    handlePromise = initDuckDb().catch((error) => {
      handlePromise = null;
      throw error;
    });
  }
  return handlePromise;
}

function escapeSqlIdentifier(name: string): string {
  return `"${name.replace(/"/g, '""')}"`;
}

function arrowTableToQueryResult(
  table: import('apache-arrow').Table,
  durationMs: number,
): QueryResult {
  const fields = table.schema.fields;
  const columns = fields.map((field) => field.name);
  const rows: Array<Record<string, CellValue>> = [];
  const rawRows = table.toArray();

  for (let r = 0; r < rawRows.length; r += 1) {
    const rawRow = rawRows[r] as Record<string, unknown>;
    const normalized: Record<string, CellValue> = {};
    for (let c = 0; c < fields.length; c += 1) {
      const field = fields[c]!;
      normalized[field.name] = normalizeArrowValue(rawRow[field.name], String(field.type));
    }
    rows.push(normalized);
  }

  return {
    columns,
    rows,
    rowCount: rows.length,
    durationMs,
  };
}

async function loadCleanedDatasetIntoDuckDb(
  cleaned: CleanedDataset,
  fileName: string,
  fileSizeBytes: number,
): Promise<DatasetSession> {
  const { db, conn } = await getDuckDb();

  // Serialize cleaned rows to canonical CSV for fast DuckDB registerFileText ingestion
  const headerLine = cleaned.columns.map((c) => c.sqlName);
  const bodyLines = cleaned.rows.map((row) =>
    row.map((cell) => {
      if (cell === null || cell === undefined) return '';
      return String(cell);
    }),
  );
  const cleanedCsv = matrixToCsv([headerLine, ...bodyLines]);
  const virtualFileName = 'querylens_active.csv';

  await db.registerFileText(virtualFileName, cleanedCsv);

  // Build explicit column type map so DuckDB uses our auto-cleaned schema deterministically
  const typeEntries = cleaned.columns
    .map((col) => `'${col.sqlName.replace(/'/g, "''")}': '${col.sqlType}'`)
    .join(', ');

  await conn.query(`DROP TABLE IF EXISTS ${DATASET_TABLE_NAME}`);
  await conn.query(`
    CREATE TABLE ${DATASET_TABLE_NAME} AS
    SELECT * FROM read_csv(
      '${virtualFileName}',
      header = true,
      delim = ',',
      quote = '"',
      escape = '"',
      nullstr = '',
      types = {${typeEntries}}
    )
  `);

  const countResult = await conn.query(`SELECT COUNT(*) AS cnt FROM ${DATASET_TABLE_NAME}`);
  const countRow = arrowTableToQueryResult(countResult, 0).rows[0];
  const rowCount = Number(countRow?.cnt ?? cleaned.rows.length);

  // Profile each column in a single fast JS pass over cleaned.rows
  // (avoids 2*N sequential Worker IPC roundtrips per dataset load).
  const profiledColumns: ColumnSchema[] = cleaned.columns.map((col, colIndex) => {
    let nullCount = 0;
    const uniqueSet = new Set<string>();
    const samples: string[] = [];
    const sampleSeen = new Set<string>();
    let minVal: string | number | null = null;
    let maxVal: string | number | null = null;

    for (let r = 0; r < cleaned.rows.length; r += 1) {
      const cell = cleaned.rows[r]?.[colIndex] ?? null;
      if (cell === null || cell === undefined || cell === '') {
        nullCount += 1;
        continue;
      }

      const str = String(cell);
      uniqueSet.add(str);

      if (samples.length < MAX_SAMPLE_VALUES && !sampleSeen.has(str)) {
        sampleSeen.add(str);
        samples.push(str);
      }

      if (col.inferredType === 'number') {
        const num = typeof cell === 'number' ? cell : Number(cell);
        if (Number.isFinite(num)) {
          if (minVal === null || num < (minVal as number)) minVal = num;
          if (maxVal === null || num > (maxVal as number)) maxVal = num;
        }
      } else {
        if (minVal === null || str < (minVal as string)) minVal = str;
        if (maxVal === null || str > (maxVal as string)) maxVal = str;
      }
    }

    return {
      originalName: col.originalName,
      sqlName: col.sqlName,
      inferredType: col.inferredType,
      nullCount,
      uniqueCount: uniqueSet.size,
      min: minVal,
      max: maxVal,
      sampleValues: samples,
    };
  });

  currentColumns = profiledColumns;

  const session: DatasetSession = {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    fileName,
    fileSizeBytes,
    rowCount,
    columnCount: profiledColumns.length,
    cleaningSummary: cleaned.cleaningSummary,
    columns: profiledColumns,
    tableName: DATASET_TABLE_NAME,
    currencyHint: cleaned.currencyHint,
    loadedAt: new Date().toISOString(),
  };

  return session;
}

async function parseSpreadsheetFile(file: File): Promise<string[][]> {
  if (file.size > MAX_FILE_SIZE_BYTES) {
    throw new DatasetValidationError('TOO_LARGE', 'File exceeds 25 MB limit.');
  }
  const lower = file.name.toLowerCase();
  if (lower.endsWith('.csv')) {
    const text = await file.text();
    return parseCsvToMatrix(text);
  }
  if (lower.endsWith('.xlsx')) {
    const XLSX = await import('xlsx');
    const buffer = await file.arrayBuffer();
    const workbook = XLSX.read(buffer, { type: 'array', cellDates: true });
    const firstSheetName = workbook.SheetNames[0];
    if (!firstSheetName) {
      throw new DatasetValidationError('EMPTY_FILE', 'Workbook contains no sheets.');
    }
    const sheet = workbook.Sheets[firstSheetName];
    if (!sheet) {
      throw new DatasetValidationError('EMPTY_FILE', 'First worksheet could not be read.');
    }
    const rawRows = XLSX.utils.sheet_to_json<Array<unknown>>(sheet, {
      header: 1,
      defval: '',
      blankrows: false,
      raw: false,
      dateNF: 'yyyy-mm-dd',
    });
    return rawRows.map((row) =>
      row.map((cell) => {
        if (cell === null || cell === undefined) return '';
        if (cell instanceof Date) return cell.toISOString().slice(0, 10);
        return String(cell);
      }),
    );
  }
  throw new DatasetValidationError('INVALID_TYPE', 'Only .csv and .xlsx files are supported.');
}

export async function ingestFile(
  file: File,
  onProgress?: (stage: 'parse' | 'duckdb') => void,
): Promise<DatasetSession> {
  onProgress?.('parse');
  const matrix = await parseSpreadsheetFile(file);
  const cleaned = cleanDatasetMatrix(matrix);
  onProgress?.('duckdb');
  return loadCleanedDatasetIntoDuckDb(cleaned, file.name, file.size);
}

export async function ingestDemoDataset(
  demoId: DemoDatasetId,
  onProgress?: (stage: 'parse' | 'duckdb') => void,
): Promise<DatasetSession> {
  const meta = getDemoDatasetById(demoId);
  onProgress?.('parse');
  const response = await fetch(meta.filePath, { cache: 'force-cache' });
  if (!response.ok) {
    throw new Error(`Failed to fetch sample dataset: ${meta.fileName}`);
  }
  const text = await response.text();
  const matrix = parseCsvToMatrix(text);
  const cleaned = cleanDatasetMatrix(matrix);
  onProgress?.('duckdb');
  return loadCleanedDatasetIntoDuckDb(
    { ...cleaned, currencyHint: cleaned.currencyHint ?? meta.currencyHint },
    meta.fileName,
    new TextEncoder().encode(text).byteLength,
  );
}

/**
 * Executes a validated read-only SQL query against DuckDB-Wasm.
 * Rejects any query that fails validateAndNormalizeSql before touching DuckDB.
 */
export async function runQuery(rawSql: string): Promise<QueryResult> {
  const guard = validateAndNormalizeSql(rawSql);
  if (!guard.ok) {
    throw new Error(guard.reason);
  }
  const { conn } = await getDuckDb();
  const started = performance.now();
  const table = await conn.query(guard.sql);
  const durationMs = Math.round(performance.now() - started);
  return arrowTableToQueryResult(table, durationMs);
}

export interface ExplorerQueryParams {
  search: string;
  page: number;
  pageSize: number;
  sortColumn: string | null;
  sortDir: 'asc' | 'desc';
}

export interface ExplorerQueryResult {
  rows: Array<Record<string, CellValue>>;
  totalMatches: number;
  columns: string[];
}

export async function queryExplorerRows(
  params: ExplorerQueryParams,
): Promise<ExplorerQueryResult> {
  const { conn } = await getDuckDb();
  const colNames = currentColumns.map((c) => c.sqlName);
  if (colNames.length === 0) {
    return { rows: [], totalMatches: 0, columns: [] };
  }

  const trimmedSearch = params.search.trim();
  let whereClause = '';
  if (trimmedSearch.length > 0) {
    const escapedTerm = trimmedSearch.toLowerCase().replace(/'/g, "''");
    const predicates = colNames.map(
      (col) => `LOWER(COALESCE(CAST(${escapeSqlIdentifier(col)} AS VARCHAR), '')) LIKE '%${escapedTerm}%'`,
    );
    whereClause = `WHERE ${predicates.join(' OR ')}`;
  }

  const safeSortCol =
    params.sortColumn && colNames.includes(params.sortColumn) ? params.sortColumn : null;
  const sortDirection = params.sortDir === 'desc' ? 'DESC' : 'ASC';
  const orderClause = safeSortCol
    ? `ORDER BY ${escapeSqlIdentifier(safeSortCol)} ${sortDirection} NULLS LAST`
    : '';

  const pageSize = Math.max(1, Math.min(100, Math.floor(params.pageSize)));
  const offset = Math.max(0, (Math.floor(params.page) - 1) * pageSize);

  const countTable = await conn.query(
    `SELECT COUNT(*) AS cnt FROM ${DATASET_TABLE_NAME} ${whereClause}`,
  );
  const totalMatches = Number(arrowTableToQueryResult(countTable, 0).rows[0]?.cnt ?? 0);

  const dataTable = await conn.query(
    `SELECT * FROM ${DATASET_TABLE_NAME} ${whereClause} ${orderClause} LIMIT ${pageSize} OFFSET ${offset}`,
  );
  const result = arrowTableToQueryResult(dataTable, 0);

  return {
    rows: result.rows,
    totalMatches,
    columns: colNames,
  };
}

export const DATASET_TABLE_NAME = 'active_dataset' as const;
export const MAX_FILE_SIZE_BYTES = 25 * 1024 * 1024;
export const MAX_ROWS = 150_000;
export const MAX_COLUMNS = 100;
export const MAX_SAMPLE_VALUES = 5;
export const MAX_QUERY_ROWS = 500;
export const MAX_INSIGHT_ROWS = 20;

export type InferredColumnType = 'number' | 'date' | 'category' | 'text';

export type ChartType = 'kpi' | 'bar' | 'line' | 'area' | 'pie' | 'table';

export type CardSource = 'auto_kpi' | 'auto_chart' | 'pinned_ai';

export type CellValue = string | number | boolean | null;

export interface ColumnSchema {
  originalName: string;
  sqlName: string;
  inferredType: InferredColumnType;
  nullCount: number;
  uniqueCount: number;
  min: string | number | null;
  max: string | number | null;
  sampleValues: string[];
}

export interface CleaningSummary {
  renamedColumns: number;
  coercedNumericColumns: string[];
  parsedDateColumns: string[];
  nullCellsDetected: number;
}

export interface DatasetSession {
  id: string;
  fileName: string;
  fileSizeBytes: number;
  rowCount: number;
  columnCount: number;
  cleaningSummary: CleaningSummary;
  columns: ColumnSchema[];
  tableName: typeof DATASET_TABLE_NAME;
  currencyHint: 'IDR' | 'USD' | null;
  loadedAt: string;
}

export interface DashboardCard {
  id: string;
  source: CardSource;
  title: string;
  chartType: ChartType;
  sql: string;
  xKey: string;
  yKeys: string[];
  rows: Array<Record<string, CellValue>>;
  insight?: string;
  currencyHint?: 'IDR' | 'USD' | null;
  isPercentage?: boolean;
  isRating?: boolean;
  order: number;
}

export type ChatMessageStatus = 'planning' | 'executing' | 'retrying' | 'done' | 'error';

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  status: ChatMessageStatus;
  resultCard?: DashboardCard;
  sql?: string;
  errorMessage?: string;
  isOutOfScope?: boolean;
  timestamp: string;
}

export interface QueryResult {
  columns: string[];
  rows: Array<Record<string, CellValue>>;
  rowCount: number;
  durationMs: number;
}

export type DemoDatasetId = 'cafe-retail-id' | 'ecommerce-global' | 'bali-tourism-ops';

export interface DemoDatasetMeta {
  id: DemoDatasetId;
  fileName: string;
  filePath: string;
  currencyHint: 'IDR' | 'USD';
  rowEstimate: number;
  colCount: number;
  title: {
    en: string;
    id: string;
  };
  subtitle: {
    en: string;
    id: string;
  };
  domainTag: {
    en: string;
    id: string;
  };
}

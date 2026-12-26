export interface QueryExecutionResult {
  success: boolean;
  statementType?: 'select' | 'insert' | 'update' | 'delete' | 'create' | 'alter' | 'drop' | 'other';
  columns?: string[];
  rows?: any[][];
  changes?: number;
  message?: string;
  error?: string;
  /** Set when the SQL is valid MySQL that the SQLite sandbox cannot run */
  unsupported?: string;
  executionTimeMs?: number;
  tableSchema?: { name: string; type: string; notnull: number; pk: number }[];
}

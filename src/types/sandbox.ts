export interface QueryExecutionResult {
  success: boolean;
  statementType?: 'select' | 'insert' | 'update' | 'delete' | 'create' | 'alter' | 'drop' | 'other';
  columns?: string[];
  rows?: any[][];
  changes?: number;
  message?: string;
  error?: string;
  executionTimeMs?: number;
  tableSchema?: { name: string; type: string; notnull: number; pk: number }[];
}

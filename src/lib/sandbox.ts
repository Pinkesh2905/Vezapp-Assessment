/**
 * Ephemeral SQL Sandbox — runs candidate queries in isolated in-memory SQLite instances.
 *
 * Uses sql.js (WASM SQLite) loaded directly from disk via fs.readFileSync to ensure
 * Next.js Turbopack / Webpack never parses or bundles the .wasm file, avoiding bundler
 * 'Can't resolve a from WASM_HELPER' and 'C:\ROOT' path errors completely.
 */

import fs from 'fs';
import path from 'path';
import { QueryExecutionResult } from '@/types/sandbox';

export type { QueryExecutionResult };

// ─── Types ───────────────────────────────────────────────────────────────────
interface SqlJsDatabase {
  run(sql: string): void;
  exec(sql: string): { columns: string[]; values: any[][] }[];
  getRowsModified(): number;
  close(): void;
}

interface SqlJsStatic {
  Database: new () => SqlJsDatabase;
}

// ─── Cached engine & SQL templates ──────────────────────────────────────────
let schemaSqlCache: string | null = null;
let seedSqlCache: string | null = null;
let sqlEnginePromise: Promise<SqlJsStatic> | null = null;

function resolveFilePath(relativePathInNodeModules: string, fallbackRelativePath: string): string {
  const candidatePaths = [
    path.join(process.cwd(), 'node_modules', relativePathInNodeModules),
    path.join(process.cwd(), fallbackRelativePath),
    path.join(__dirname, '..', '..', 'node_modules', relativePathInNodeModules),
    path.join(__dirname, '..', '..', '..', 'node_modules', relativePathInNodeModules),
  ];

  for (const p of candidatePaths) {
    if (fs.existsSync(p)) {
      return p;
    }
  }

  return path.join(process.cwd(), 'node_modules', relativePathInNodeModules);
}

import { createRequire } from 'module';

function getSqlEngine(): Promise<SqlJsStatic> {
  if (!sqlEnginePromise) {
    sqlEnginePromise = (async () => {
      const wasmPath = resolveFilePath('sql.js/dist/sql-wasm.wasm', 'public/sql-wasm.wasm');
      const jsPath = resolveFilePath('sql.js/dist/sql-wasm.js', 'node_modules/sql.js/dist/sql-wasm.js');

      const wasmBuffer = fs.readFileSync(wasmPath);
      const wasmBinary = new Uint8Array(wasmBuffer).buffer as ArrayBuffer;

      const jsCode = fs.readFileSync(jsPath, 'utf8');
      const moduleObj = { exports: {} as any };

      const nodeRequire = createRequire(path.join(process.cwd(), 'package.json'));

      // Evaluate sql-wasm.js directly without triggering bundler import/require hooks
      const runner = new Function('module', 'exports', 'require', '__dirname', '__filename', jsCode);
      runner(moduleObj, moduleObj.exports, nodeRequire, path.dirname(jsPath), jsPath);

      const initSqlJs = moduleObj.exports?.default || moduleObj.exports;
      return await initSqlJs({ wasmBinary });
    })();
  }
  return sqlEnginePromise;
}

function getInitSql(): { schemaSql: string; seedSql: string } {
  if (!schemaSqlCache) {
    const schemaPath = path.join(process.cwd(), 'sandbox', 'schema.sql');
    schemaSqlCache = fs.readFileSync(schemaPath, 'utf8');
  }
  if (!seedSqlCache) {
    const seedPath = path.join(process.cwd(), 'sandbox', 'seed.sql');
    seedSqlCache = fs.readFileSync(seedPath, 'utf8');
  }
  return { schemaSql: schemaSqlCache, seedSql: seedSqlCache };
}

/**
 * Validates candidate SQL statement for security & multi-statement stacking.
 */
export function validateCandidateSql(sql: string): { valid: boolean; error?: string; statementType?: string } {
  const trimmed = sql.trim();
  if (!trimmed) {
    return { valid: false, error: 'Query cannot be empty' };
  }

  // 1. Multi-statement stacking rejection
  const strippedOfStrings = trimmed.replace(/'(?:''|[^'])*'/g, "''").replace(/"(?:""|[^"])*"/g, '""');
  const cleanSemicolons = strippedOfStrings.replace(/;\s*$/, ''); // ignore trailing semicolon
  if (cleanSemicolons.includes(';')) {
    return {
      valid: false,
      error: 'Security Notice: Multiple stacked SQL statements are disallowed. Please submit only a single SQL statement.',
    };
  }

  // 2. Reject dangerous administrative / pragma patterns
  const upper = trimmed.toUpperCase();
  const dangerousPatterns = [
    /\bPRAGMA\b/i,
    /\bATTACH\s+DATABASE\b/i,
    /\bATTACH\b/i,
    /\bDETACH\b/i,
    /\bLOAD_EXTENSION\b/i,
    /\bVACUUM\b/i,
    /\bSQLITE_MASTER\b.*(?:INSERT|UPDATE|DELETE|DROP)/i,
  ];

  for (const pattern of dangerousPatterns) {
    if (pattern.test(upper)) {
      return {
        valid: false,
        error: 'Forbidden command: Administrative, file-attachment, or pragma statements are disallowed.',
      };
    }
  }

  // 3. Determine statement type
  let statementType = 'other';
  if (/^\s*SELECT\b/i.test(trimmed)) statementType = 'select';
  else if (/^\s*INSERT\b/i.test(trimmed)) statementType = 'insert';
  else if (/^\s*UPDATE\b/i.test(trimmed)) statementType = 'update';
  else if (/^\s*DELETE\b/i.test(trimmed)) statementType = 'delete';
  else if (/^\s*CREATE\s+TABLE\b/i.test(trimmed)) statementType = 'create';
  else if (/^\s*ALTER\s+TABLE\b/i.test(trimmed)) statementType = 'alter';
  else if (/^\s*DROP\s+TABLE\b/i.test(trimmed)) statementType = 'drop';

  return { valid: true, statementType };
}

/**
 * Executes a candidate query against an ephemeral in-memory WASM SQLite clone.
 * Closes and discards the database immediately after execution.
 */
export async function executeInEphemeralSandbox(
  candidateSql: string,
  options?: {
    verificationQuery?: string | null;
    targetTableName?: string | null;
  }
): Promise<QueryExecutionResult> {
  const startTime = Date.now();

  // Validate query
  const validation = validateCandidateSql(candidateSql);
  if (!validation.valid) {
    return {
      success: false,
      error: validation.error,
      executionTimeMs: Date.now() - startTime,
    };
  }

  let db: SqlJsDatabase | null = null;

  try {
    const SQL = await getSqlEngine();
    // 1. Create fresh in-memory SQLite instance
    db = new SQL.Database();

    // 2. Initialize schema & seed data
    const { schemaSql, seedSql } = getInitSql();
    db.run(schemaSql);
    db.run(seedSql);

    const statementType = validation.statementType as any;

    if (statementType === 'select') {
      // Execute SELECT query
      const res = db.exec(candidateSql);

      let columns: string[] = [];
      let rows: any[][] = [];

      if (res.length > 0) {
        columns = res[0].columns;
        rows = res[0].values;
      }

      return {
        success: true,
        statementType: 'select',
        columns,
        rows,
        message: `${rows.length} row(s) returned`,
        executionTimeMs: Date.now() - startTime,
      };
    }

    if (statementType === 'insert' || statementType === 'update' || statementType === 'delete') {
      // Execute DML statement
      db.run(candidateSql);
      const changes = db.getRowsModified();

      let verificationColumns: string[] | undefined;
      let verificationRows: any[][] | undefined;

      // If verification query provided, run it against modified clone
      if (options?.verificationQuery && options.verificationQuery.trim()) {
        try {
          const vRes = db.exec(options.verificationQuery);
          if (vRes.length > 0) {
            verificationColumns = vRes[0].columns;
            verificationRows = vRes[0].values;
          } else {
            verificationColumns = [];
            verificationRows = [];
          }
        } catch {
          // verification query error
        }
      }

      return {
        success: true,
        statementType,
        changes,
        columns: verificationColumns,
        rows: verificationRows,
        message: `Statement executed successfully. ${changes} row(s) affected.`,
        executionTimeMs: Date.now() - startTime,
      };
    }

    if (statementType === 'create' || statementType === 'alter' || statementType === 'drop') {
      // Execute DDL statement
      db.run(candidateSql);

      // Check table schema if target table specified or extract table name from query
      let tableInfo: any[] = [];
      const targetTable = options?.targetTableName || extractTableNameFromDdl(candidateSql);
      if (targetTable) {
        try {
          const pragmaRes = db.exec(`PRAGMA table_info(${targetTable})`);
          if (pragmaRes.length > 0) {
            const cols = pragmaRes[0].columns;
            const vals = pragmaRes[0].values;
            const nameIdx = cols.indexOf('name');
            const typeIdx = cols.indexOf('type');
            const notnullIdx = cols.indexOf('notnull');
            const pkIdx = cols.indexOf('pk');

            tableInfo = vals.map((r) => ({
              name: String(r[nameIdx]),
              type: String(r[typeIdx]),
              notnull: Number(r[notnullIdx]),
              pk: Number(r[pkIdx]),
            }));
          }
        } catch {
          // ignore
        }
      }

      return {
        success: true,
        statementType,
        tableSchema: tableInfo,
        message: `Schema updated successfully.`,
        executionTimeMs: Date.now() - startTime,
      };
    }

    // Default execution
    db.run(candidateSql);
    return {
      success: true,
      statementType: 'other',
      message: 'Query executed successfully.',
      executionTimeMs: Date.now() - startTime,
    };
  } catch (err: any) {
    return {
      success: false,
      error: err.message || 'SQL Execution Error',
      executionTimeMs: Date.now() - startTime,
    };
  } finally {
    // 3. Immediately close and destroy the in-memory clone
    if (db) {
      try {
        db.close();
      } catch {
        // ignore
      }
    }
  }
}

function extractTableNameFromDdl(sql: string): string | null {
  const createMatch = sql.match(/CREATE\s+TABLE\s+(?:IF\s+NOT\s+EXISTS\s+)?([a-zA-Z0-9_]+)/i);
  if (createMatch) return createMatch[1];
  const alterMatch = sql.match(/ALTER\s+TABLE\s+([a-zA-Z0-9_]+)/i);
  if (alterMatch) return alterMatch[1];
  const dropMatch = sql.match(/DROP\s+TABLE\s+(?:IF\s+EXISTS\s+)?([a-zA-Z0-9_]+)/i);
  if (dropMatch) return dropMatch[1];
  return null;
}

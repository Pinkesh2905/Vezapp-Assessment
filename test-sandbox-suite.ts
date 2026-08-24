/**
 * Full Sandbox Test Suite — verifies WASM loading, security, and query execution.
 *
 * Tests:
 *   1. WASM binary loads successfully
 *   2. Multi-statement stacking blocked
 *   3. PRAGMA / ATTACH / DETACH / VACUUM blocked
 *   4. Legitimate SELECT queries work
 *   5. INSERT / UPDATE / DELETE / CREATE / ALTER work
 *   6. The exact user-reported query: SELECT SUM(amount) as "TotalRevenue" from orders
 *   7. Engineering department query from screenshot
 */

import { executeInEphemeralSandbox, validateCandidateSql } from './src/lib/sandbox';

async function runTests() {
  console.log('='.repeat(80));
  console.log('  SQL SANDBOX TEST SUITE — WASM LOADER + SECURITY + QUERIES');
  console.log('='.repeat(80));

  const results: { test: string; status: string; detail: string }[] = [];

  // ─── PART 1: SECURITY TESTS ──────────────────────────────────────────────
  console.log('\n--- PART 1: SECURITY VALIDATION ---\n');

  const securityTests = [
    {
      name: 'Multi-statement injection (DROP TABLE)',
      sql: 'SELECT 1; DROP TABLE employees;',
      expectBlocked: true,
    },
    {
      name: 'Multi-statement injection (UPDATE salary)',
      sql: 'SELECT * FROM employees; UPDATE employees SET salary = 999999;',
      expectBlocked: true,
    },
    {
      name: 'PRAGMA command',
      sql: 'PRAGMA table_info(employees);',
      expectBlocked: true,
    },
    {
      name: 'ATTACH DATABASE',
      sql: "ATTACH DATABASE 'malicious.db' AS evil;",
      expectBlocked: true,
    },
    {
      name: 'DETACH DATABASE',
      sql: 'DETACH DATABASE evil;',
      expectBlocked: true,
    },
    {
      name: 'VACUUM',
      sql: 'VACUUM;',
      expectBlocked: true,
    },
    {
      name: 'Empty query',
      sql: '   ',
      expectBlocked: true,
    },
  ];

  for (const t of securityTests) {
    const v = validateCandidateSql(t.sql);
    const blocked = !v.valid;
    const pass = blocked === t.expectBlocked;
    results.push({
      test: t.name,
      status: pass ? '✅ PASS' : '❌ FAIL',
      detail: blocked ? `⛔ BLOCKED: ${v.error}` : `✅ ALLOWED (type: ${v.statementType})`,
    });
  }

  // ─── PART 2: EXECUTION TESTS (WASM BINARY LOADING) ───────────────────────
  console.log('\n--- PART 2: QUERY EXECUTION (WASM ENGINE) ---\n');

  const executionTests = [
    {
      name: 'Legitimate SELECT (all employees)',
      sql: 'SELECT * FROM employees;',
      expectSuccess: true,
    },
    {
      name: 'SELECT with WHERE + ORDER BY',
      sql: "SELECT emp_id, emp_name, salary FROM employees WHERE department = 'Engineering' ORDER BY salary DESC;",
      expectSuccess: true,
    },
    {
      name: '⭐ USER SCREENSHOT QUERY: SUM(amount) as TotalRevenue',
      sql: 'SELECT SUM(amount) as "TotalRevenue" from orders;',
      expectSuccess: true,
    },
    {
      name: 'SELECT with JOIN (orders + customers)',
      sql: 'SELECT o.order_id, c.customer_name, o.product, o.amount FROM orders o JOIN customers c ON o.customer_id = c.customer_id;',
      expectSuccess: true,
    },
    {
      name: 'INSERT into employees',
      sql: "INSERT INTO employees (emp_id, emp_name, department, salary, join_date) VALUES (100, 'Test User', 'QA', 55000, '2024-06-01');",
      expectSuccess: true,
    },
    {
      name: 'UPDATE salary',
      sql: "UPDATE employees SET salary = 75000 WHERE emp_name = 'Test User';",
      expectSuccess: true,
    },
    {
      name: "DELETE a row",
      sql: "DELETE FROM employees WHERE emp_name = 'Test User';",
      expectSuccess: true,
    },
    {
      name: 'CREATE TABLE',
      sql: 'CREATE TABLE test_table (id INTEGER PRIMARY KEY, name TEXT);',
      expectSuccess: true,
    },
    {
      name: 'ALTER TABLE (on existing employees table)',
      sql: 'ALTER TABLE employees ADD COLUMN email TEXT;',
      expectSuccess: true,
    },
    {
      name: 'Syntax error query',
      sql: 'SELECT FROM WHERE employees;',
      expectSuccess: false,
    },
  ];

  for (const t of executionTests) {
    try {
      const result = await executeInEphemeralSandbox(t.sql);
      const pass = result.success === t.expectSuccess;
      let detail = '';
      if (result.success) {
        if (result.columns && result.rows) {
          detail = `${result.rows.length} row(s), cols: [${result.columns.join(', ')}]`;
          // Print first 3 rows for verification
          if (result.rows.length > 0) {
            detail += ` | sample: ${JSON.stringify(result.rows.slice(0, 3))}`;
          }
        } else {
          detail = result.message || 'OK';
        }
      } else {
        detail = `Error: ${result.error}`;
      }
      results.push({
        test: t.name,
        status: pass ? '✅ PASS' : '❌ FAIL',
        detail,
      });
    } catch (err: any) {
      results.push({
        test: t.name,
        status: '❌ CRASH',
        detail: `Exception: ${err.message}`,
      });
    }
  }

  // ─── RESULTS TABLE ────────────────────────────────────────────────────────
  console.log('\n' + '='.repeat(80));
  console.log('  TEST RESULTS');
  console.log('='.repeat(80));
  console.table(results.map(r => ({
    'Test': r.test,
    'Status': r.status,
    'Detail': r.detail.substring(0, 120),
  })));

  const passed = results.filter(r => r.status === '✅ PASS').length;
  const failed = results.filter(r => r.status !== '✅ PASS').length;
  console.log(`\n  TOTAL: ${results.length} | PASSED: ${passed} | FAILED: ${failed}`);

  if (failed > 0) {
    console.log('\n  ⚠️  SOME TESTS FAILED');
    process.exit(1);
  } else {
    console.log('\n  ✅ ALL TESTS PASSED');
  }
}

runTests().catch(err => {
  console.error('FATAL ERROR:', err);
  process.exit(1);
});

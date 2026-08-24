import { validateCandidateSql, executeInEphemeralSandbox } from './src/lib/sandbox';
import { normalizeFormula, evaluateCandidateFormula, evaluateBasicFormula } from './src/lib/excel-evaluator';

async function runTests() {
  console.log('================================================================');
  console.log('           PHASE 6 & PHASE 7 SANITY & EDGE CASE TESTS           ');
  console.log('================================================================\n');

  // -------------------------------------------------------------
  // 1. PHASE 6 SQL SANDBOX TESTS
  // -------------------------------------------------------------
  console.log('--- [1] SQL SANDBOX TESTS ---');

  // Test A: Multi-statement stacking rejection
  const multiStatementSql = "SELECT 1; DROP TABLE employees;";
  const multiStmtResult = validateCandidateSql(multiStatementSql);
  console.log('Test A (Multi-statement stacking):', multiStmtResult.valid === false ? '✅ PASSED (Blocked)' : '❌ FAILED');
  console.log('   Error message:', multiStmtResult.error);

  // Test B: Forbidden PRAGMA / ATTACH
  const attachSql = "ATTACH DATABASE 'foo.db' AS foo;";
  const attachResult = validateCandidateSql(attachSql);
  console.log('Test B (ATTACH DATABASE rejection):', attachResult.valid === false ? '✅ PASSED (Blocked)' : '❌ FAILED');

  const pragmaSql = "PRAGMA table_info(employees);";
  const pragmaResult = validateCandidateSql(pragmaSql);
  console.log('Test C (PRAGMA rejection):', pragmaResult.valid === false ? '✅ PASSED (Blocked)' : '❌ FAILED');

  // Test D: Legitimate SELECT query
  const selectSql = "SELECT emp_id, emp_name, salary FROM employees WHERE department = 'Engineering' ORDER BY salary DESC;";
  const selectExec = await executeInEphemeralSandbox(selectSql);
  if (!selectExec.success) {
    console.log('Test D Error:', selectExec.error);
  }
  console.log('Test D (SELECT execution):', selectExec.success ? '✅ PASSED' : '❌ FAILED', `(${selectExec.rows?.length} rows returned)`);

  // Test E: Legitimate INSERT with verification query
  const insertSql = "INSERT INTO employees (emp_id, emp_name, department, salary, join_date) VALUES (99, 'Test Candidate', 'Analytics', 80000, '2024-01-01');";
  const insertExec = await executeInEphemeralSandbox(insertSql, {
    verificationQuery: "SELECT emp_name, department FROM employees WHERE emp_id = 99;",
  });
  if (!insertExec.success) {
    console.log('Test E Error:', insertExec.error);
  }
  console.log('Test E (INSERT execution + Verification):', insertExec.success && insertExec.rows?.length === 1 ? '✅ PASSED' : '❌ FAILED', `(Rows affected: ${insertExec.changes}, Verified: ${insertExec.rows?.[0]?.[0]})`);

  // Test F: Legitimate CREATE TABLE
  const createSql = "CREATE TABLE test_analytics (metric_id INTEGER PRIMARY KEY, metric_name TEXT, val REAL);";
  const createExec = await executeInEphemeralSandbox(createSql);
  if (!createExec.success) {
    console.log('Test F Error:', createExec.error);
  }
  console.log('Test F (CREATE TABLE execution):', createExec.success && createExec.tableSchema?.length === 3 ? '✅ PASSED' : '❌ FAILED', `(Columns created: ${createExec.tableSchema?.map(c => c.name).join(', ')})`);

  // Test G: Ephemeral isolation check (Confirm previous INSERT did NOT persist)
  const isolationCheck = await executeInEphemeralSandbox("SELECT * FROM employees WHERE emp_id = 99;");
  if (!isolationCheck.success) {
    console.log('Test G Error:', isolationCheck.error);
  }
  console.log('Test G (Ephemeral Isolation Check):', isolationCheck.rows?.length === 0 ? '✅ PASSED (Isolated, 0 leaked rows)' : '❌ FAILED (Leaked state!)');


  // -------------------------------------------------------------
  // 2. PHASE 7 EXCEL FORMULA EVALUATION TESTS
  // -------------------------------------------------------------
  console.log('\n--- [2] EXCEL FORMULA TESTS ---');

  const sampleGridJson = JSON.stringify({
    headers: ['A (Region)', 'B (Sales)'],
    rows: [
      ['North', 1500],
      ['South', 2300],
      ['East', 1800],
      ['West', 3100],
      ['Central', 2100]
    ]
  });

  const sumPatternsJson = JSON.stringify(['=SUM(B2:B6)', 'SUM(B2:B6)', '=SUM(B2:B10)']);

  const excelVariants = [
    { name: 'Exact standard', input: '=SUM(B2:B6)' },
    { name: 'No leading =', input: 'SUM(B2:B6)' },
    { name: 'Extra spaces inside & outside', input: '  =  SUM ( B2 : B6 )  ' },
    { name: 'Trailing comma inside parens', input: '=SUM(B2:B6, )' },
    { name: 'Lower/mixed case', input: '=sum(b2:b6)' },
    { name: 'Absolute references ($B$2:$B$6)', input: '=SUM($B$2:$B$6)' },
    { name: 'Partial absolute references ($B2:B$6)', input: '=SUM($B2:B$6)' },
  ];

  console.log('Testing SUM variants:');
  excelVariants.forEach((v) => {
    const res = evaluateCandidateFormula(v.input, sumPatternsJson, sampleGridJson);
    console.log(`  - [${v.name}] "${v.input}":`, res.passed ? '✅ PASSED' : '❌ FAILED', `(${res.reason})`);
  });

  // VLOOKUP Variants Test
  const vlookupPatterns = JSON.stringify(['=VLOOKUP(F2, A2:D50, 4, FALSE)', 'VLOOKUP(F2, A2:D50, 4, 0)']);
  const vlookupVariants = [
    '=VLOOKUP(F2, A2:D50, 4, FALSE)',
    '=vlookup(f2, a2:d50, 4, false)',
    '=VLOOKUP( $F$2, $A$2:$D$50, 4, FALSE )',
    '=VLOOKUP(F2,A2:D50,4,0)',
    'VLOOKUP(F2, A2:D50, 4, 0)',
  ];

  console.log('\nTesting VLOOKUP variants:');
  vlookupVariants.forEach((v) => {
    const res = evaluateCandidateFormula(v, vlookupPatterns);
    console.log(`  - "${v}":`, res.passed ? '✅ PASSED' : '❌ FAILED');
  });

  // Unsupported / Out of scope function test (Should route to manual review)
  const unsupportedFormula = '=FORECAST.ETS(A2, B2:B10, C2:C10)';
  const unsuppResult = evaluateCandidateFormula(unsupportedFormula, sumPatternsJson);
  console.log('\nTesting Unsupported Function fallback (FORECAST.ETS):');
  console.log('  Result:', unsuppResult.needsManualReview ? '✅ PASSED (Flagged for manual review)' : '❌ FAILED');
  console.log('  Reason:', unsuppResult.reason);

  console.log('\n================================================================');
}

runTests().catch(console.error);

import { validateCandidateSql, executeInEphemeralSandbox } from './src/lib/sandbox';
import { 
  normalizeFormula, 
  evaluateCandidateFormula, 
  extractFunctionName,
  isApprovedFunction,
  APPROVED_EXCEL_FUNCTIONS 
} from './src/lib/excel-evaluator';

async function runDetailedVerification() {
  console.log('========================================================================');
  console.log('         DETAILED VERIFICATION & AUDIT: PHASES 6 & 7            ');
  console.log('========================================================================\n');

  // --------------------------------------------------------------------------
  // PART 1: UNAPPROVED FUNCTION / OUT-OF-SCOPE FALLBACK VERIFICATION
  // --------------------------------------------------------------------------
  console.log('------------------------------------------------------------------------');
  console.log('PART 1: OUT-OF-SCOPE FUNCTION HANDLING (STRICT FALLBACK VERIFICATION)');
  console.log('Approved 7 Functions:', APPROVED_EXCEL_FUNCTIONS.join(', '));
  console.log('------------------------------------------------------------------------');

  const unapprovedTestCases = [
    '=FORECAST.ETS(A2, B2:B10, C2:C10)',
    '=XLOOKUP(F2, A2:A50, D2:D50)',
    '=INDEX(D2:D50, MATCH(F2, A2:A50, 0))',
    '=LAMBDA(x, x * 2)(B2)',
    '=QUERY(A1:D50, "SELECT A, B WHERE C > 100")',
  ];

  const unapprovedTable: any[] = [];
  unapprovedTestCases.forEach((input) => {
    const fn = extractFunctionName(input);
    const approved = isApprovedFunction(fn);
    const result = evaluateCandidateFormula(input, JSON.stringify(['=SUM(B2:B10)']));
    unapprovedTable.push({
      'Candidate Input': input,
      'Extracted Function': fn,
      'Is Approved?': approved ? 'YES' : 'NO',
      'Auto-Score Passed?': result.passed,
      'needsManualReview?': result.needsManualReview,
      'System Reason': result.reason,
    });
  });
  console.table(unapprovedTable);


  // --------------------------------------------------------------------------
  // PART 2: ALL 7 APPROVED EXCEL FUNCTIONS (VARIANTS + DELIBERATELY WRONG TESTS)
  // --------------------------------------------------------------------------
  console.log('\n------------------------------------------------------------------------');
  console.log('PART 2: ALL 7 APPROVED FUNCTIONS — VARIANT & WRONG FORMULA AUDIT');
  console.log('------------------------------------------------------------------------');

  const sampleGridJson = JSON.stringify({
    headers: ['A (Region)', 'B (Sales)', 'C (Target)', 'D (Dept)'],
    rows: [
      ['North', 1500, 1000, 'Sales'],
      ['South', 2300, 2000, 'Marketing'],
      ['East', 1800, 1800, 'Finance'],
      ['West', 3100, 2500, 'Sales'],
      ['Central', 2100, 2000, 'Support'],
    ],
  });

  const functionTestSuites = [
    {
      functionName: '1. SUM',
      acceptablePatterns: ['=SUM(B2:B6)', 'SUM(B2:B6)'],
      tests: [
        { type: 'Standard Exact', input: '=SUM(B2:B6)' },
        { type: 'Whitespace', input: '  =  SUM (  B2 : B6  )  ' },
        { type: 'Trailing Comma', input: '=SUM(B2:B6, )' },
        { type: 'Mixed Case', input: '=sUm(b2:b6)' },
        { type: 'Absolute Reference ($B$2:$B$6)', input: '=SUM($B$2:$B$6)' },
        { type: 'Partial Absolute ($B2:B$6)', input: '=SUM($B2:B$6)' },
        { type: 'DELIBERATELY WRONG (Wrong range)', input: '=SUM(B2:B3)' },
        { type: 'DELIBERATELY WRONG (Wrong column)', input: '=SUM(C2:C6)' },
      ],
    },
    {
      functionName: '2. AVERAGE',
      acceptablePatterns: ['=AVERAGE(B2:B6)', 'AVERAGE(B2:B6)'],
      tests: [
        { type: 'Standard Exact', input: '=AVERAGE(B2:B6)' },
        { type: 'Whitespace', input: '= AVERAGE( B2:B6 )' },
        { type: 'Trailing Comma', input: '=AVERAGE(B2:B6,)' },
        { type: 'Mixed Case', input: '=average(b2:b6)' },
        { type: 'Absolute Reference', input: '=AVERAGE($B$2:$B$6)' },
        { type: 'DELIBERATELY WRONG (Wrong range)', input: '=AVERAGE(B2:B4)' },
      ],
    },
    {
      functionName: '3. COUNT',
      acceptablePatterns: ['=COUNT(B2:B6)', 'COUNT(B2:B6)'],
      tests: [
        { type: 'Standard Exact', input: '=COUNT(B2:B6)' },
        { type: 'Whitespace', input: '= COUNT(  B2:B6  )' },
        { type: 'Trailing Comma', input: '=COUNT(B2:B6,)' },
        { type: 'Mixed Case', input: '=cOuNt(B2:B6)' },
        { type: 'Absolute Reference', input: '=COUNT($B$2:$B$6)' },
        { type: 'DELIBERATELY WRONG (Wrong range)', input: '=COUNT(B2:B3)' },
      ],
    },
    {
      functionName: '4. MAX',
      acceptablePatterns: ['=MAX(B2:B6)', 'MAX(B2:B6)'],
      tests: [
        { type: 'Standard Exact', input: '=MAX(B2:B6)' },
        { type: 'Whitespace', input: '=  MAX( B2:B6 ) ' },
        { type: 'Trailing Comma', input: '=MAX(B2:B6,)' },
        { type: 'Mixed Case', input: '=max(b2:b6)' },
        { type: 'Absolute Reference', input: '=MAX($B$2:$B$6)' },
        { type: 'DELIBERATELY WRONG (Wrong column)', input: '=MAX(C2:C6)' },
      ],
    },
    {
      functionName: '5. MIN',
      acceptablePatterns: ['=MIN(B2:B6)', 'MIN(B2:B6)'],
      tests: [
        { type: 'Standard Exact', input: '=MIN(B2:B6)' },
        { type: 'Whitespace', input: '= MIN ( B2:B6 ) ' },
        { type: 'Trailing Comma', input: '=MIN(B2:B6,)' },
        { type: 'Mixed Case', input: '=min(B2:b6)' },
        { type: 'Absolute Reference', input: '=MIN($B$2:$B$6)' },
        { type: 'DELIBERATELY WRONG (Wrong range)', input: '=MIN(B3:B6)' },
      ],
    },
    {
      functionName: '6. IF',
      acceptablePatterns: ['=IF(B2>=C2, "Bonus", "No Bonus")', 'IF(B2>=C2, "Bonus", "No Bonus")'],
      tests: [
        { type: 'Standard Exact', input: '=IF(B2>=C2, "Bonus", "No Bonus")' },
        { type: 'Whitespace & Single quotes', input: '= IF( B2 >= C2 , \'Bonus\' , \'No Bonus\' )' },
        { type: 'Mixed Case', input: '=if(b2>=c2, "Bonus", "No Bonus")' },
        { type: 'Absolute Reference', input: '=IF($B$2>=$C$2, "Bonus", "No Bonus")' },
        { type: 'DELIBERATELY WRONG (Inverted logic)', input: '=IF(B2<C2, "Bonus", "No Bonus")' },
      ],
    },
    {
      functionName: '7. VLOOKUP',
      acceptablePatterns: [
        '=VLOOKUP(F2, A2:D6, 2, FALSE)',
        'VLOOKUP(F2, A2:D6, 2, FALSE)',
        '=VLOOKUP(F2, A2:D6, 2, 0)',
      ],
      tests: [
        { type: 'Standard Exact (FALSE)', input: '=VLOOKUP(F2, A2:D6, 2, FALSE)' },
        { type: 'Standard Exact (0 for exact match)', input: '=VLOOKUP(F2, A2:D6, 2, 0)' },
        { type: 'Whitespace', input: '=  VLOOKUP(  F2 ,  A2:D6 ,  2 ,  FALSE  ) ' },
        { type: 'Mixed Case', input: '=vlookup(f2, a2:d6, 2, false)' },
        { type: 'Absolute Reference ($A$2:$D$6)', input: '=VLOOKUP($F$2, $A$2:$D$6, 2, FALSE)' },
        { type: 'DELIBERATELY WRONG (Wrong column index 3)', input: '=VLOOKUP(F2, A2:D6, 3, FALSE)' },
        { type: 'DELIBERATELY WRONG (Wrong lookup cell F3)', input: '=VLOOKUP(F3, A2:D6, 2, FALSE)' },
      ],
    },
  ];

  for (const suite of functionTestSuites) {
    console.log(`\n>>> Function: ${suite.functionName}`);
    const results: any[] = [];
    for (const t of suite.tests) {
      const res = evaluateCandidateFormula(
        t.input,
        JSON.stringify(suite.acceptablePatterns),
        sampleGridJson
      );
      results.push({
        'Test Variant': t.type,
        'Literal Candidate Input': t.input,
        'Passed?': res.passed ? '✅ PASS' : '❌ FAIL',
        'needsManualReview?': res.needsManualReview ? '⚠️ TRUE' : 'FALSE',
        'Reason / Evaluated Output': res.reason || `Value: ${res.evaluatedValue}`,
      });
    }
    console.table(results);
  }


  // --------------------------------------------------------------------------
  // PART 3: SQL SANDBOX SECURITY CHECKS & LITERAL ERROR MESSAGES
  // --------------------------------------------------------------------------
  console.log('\n------------------------------------------------------------------------');
  console.log('PART 3: SQL SANDBOX SECURITY & ERROR MESSAGES SHOWN TO CANDIDATE');
  console.log('------------------------------------------------------------------------');

  const sqlSecurityTests = [
    {
      testName: 'Multi-statement injection (DROP TABLE)',
      sql: 'SELECT 1; DROP TABLE employees;',
    },
    {
      testName: 'Multi-statement injection (UPDATE salary)',
      sql: 'SELECT * FROM employees; UPDATE employees SET salary = 999999;',
    },
    {
      testName: 'PRAGMA command injection (PRAGMA table_info)',
      sql: 'PRAGMA table_info(employees);',
    },
    {
      testName: 'ATTACH DATABASE injection',
      sql: "ATTACH DATABASE 'malicious.db' AS evil;",
    },
    {
      testName: 'DETACH DATABASE injection',
      sql: 'DETACH DATABASE evil;',
    },
    {
      testName: 'VACUUM administrative statement',
      sql: 'VACUUM;',
    },
    {
      testName: 'Empty query execution',
      sql: '   ',
    },
    {
      testName: 'Syntax error query',
      sql: 'SELECT FROM WHERE employees;',
    },
    {
      testName: 'Legitimate single SELECT query (Sanity check)',
      sql: 'SELECT emp_id, emp_name, salary FROM employees WHERE department = "Engineering";',
    },
  ];

  const sqlAuditTable: any[] = [];
  for (const st of sqlSecurityTests) {
    const exec = await executeInEphemeralSandbox(st.sql);
    sqlAuditTable.push({
      'Test Scenario': st.testName,
      'Submitted SQL': st.sql,
      'Allowed?': exec.success ? '✅ YES' : '⛔ BLOCKED',
      'Candidate UI Error Banner': exec.error || `Success: ${exec.message}`,
    });
  }
  console.table(sqlAuditTable);

  console.log('\n========================================================================');
  console.log('                      DETAILED AUDIT COMPLETE                           ');
  console.log('========================================================================');
}

runDetailedVerification().catch(console.error);

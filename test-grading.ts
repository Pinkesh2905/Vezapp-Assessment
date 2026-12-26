/** Regression tests for SQL and Excel auto-grading. Run: npx tsx test-grading.ts */
import { executeInEphemeralSandbox } from './src/lib/sandbox';
import { gradeAnswer } from './src/lib/scoring';
import { evaluateCandidateFormula } from './src/lib/excel-evaluator';
import { chooseQuestions } from './src/lib/test-builder';

let failed = 0;
function check(name: string, got: unknown, want: unknown) {
  if (JSON.stringify(got) !== JSON.stringify(want)) {
    failed++;
    console.log(`FAIL ${name}\n   got  ${JSON.stringify(got)}\n   want ${JSON.stringify(want)}`);
  }
}

async function main() {
  // ── MySQL syntax the sandbox must accept: [sql, first row] ────────────────
  const mysql: [string, unknown[]][] = [
    ["SELECT YEAR('2026-04-05'), MONTH('2026-04-05'), DAY('2026-04-05')", [2026, 4, 5]],
    ["SELECT DATE_FORMAT('2026-04-05', '%d-%m-%Y'), DATE_FORMAT('2026-04-05','%b %y')", ['05-04-2026', 'Apr 26']],
    ["SELECT STR_TO_DATE('05-04-2026', '%d-%m-%Y')", ['2026-04-05']],
    ["SELECT DATEDIFF('2026-05-01','2026-04-01'), TIMESTAMPDIFF(MINUTE,'2026-04-01 08:30:00','2026-04-01 10:00:00')", [30, 90]],
    ["SELECT DATE_ADD('2026-01-31', INTERVAL 1 MONTH), DATE_SUB('2026-04-01', INTERVAL 7 DAY)", ['2026-02-28', '2026-03-25']],
    ["SELECT CONCAT('a','-',1), CONCAT_WS('/', 'x', NULL, 'y'), LEFT('H2601',1), RIGHT('H2601',2), MID('H2601',2,2)", ['a-1', 'x/y', 'H', '01', '26']],
    ["SELECT IF(1>2,'y','n'), IFNULL(NULL,5), NULLIF(3,3)", ['n', 5, null]],
    ["SELECT 7/2, 7 DIV 2, MOD(7,3), 7 % 3", [3.5, 3, 1, 1]],
    ["SELECT CAST('12' AS UNSIGNED), CAST('9.456' AS DECIMAL(5,2))", [12, 9.46]],
    ["SELECT SUBSTRING_INDEX('a-b-c','-',2), FIND_IN_SET('b','a,b,c'), LOCATE('b','abc')", ['a-b', 2, 2]],
    ["SELECT department, COUNT(*) FROM employees WHERE department = 'engineering' GROUP BY department -- comment", ['Engineering', 3]],
    ["SELECT heat_code, GROUP_CONCAT(DISTINCT part_code ORDER BY part_code SEPARATOR ', ') AS p FROM pouring GROUP BY heat_code ORDER BY heat_code LIMIT 1;", ['H2601', 'P101, P103']],
    ["WITH t AS (SELECT part_code, SUM(rej_qty) r FROM rejections GROUP BY part_code) SELECT * FROM t ORDER BY r DESC LIMIT 1", ['P105', 17]],
    ["(SELECT part_code FROM parts ORDER BY part_code LIMIT 1)", ['P101']],
    ["(SELECT part_code FROM parts WHERE grade='SG600') UNION ALL (SELECT grade FROM parts ORDER BY part_code LIMIT 1)", ['P105']],
    ["SELECT `part_name` FROM `parts` WHERE part_name REGEXP '^Gear'", ['Gear Blank']],
    ["SELECT part_code, RANK() OVER (ORDER BY SUM(rej_qty) DESC) FROM rejections GROUP BY part_code LIMIT 1", ['P105', 1]],
    ['SELECT part_name AS "Part Name" FROM parts WHERE part_code = "P103"', ['Pump Casing']],
    ["SELECT emp_name FROM employees WHERE emp_name LIKE '%;%' LIMIT 1", undefined as never],
    ["DESCRIBE stock", ['item_code', 'TEXT', 'YES', 'PRI']],
  ];
  for (const [sql, want] of mysql) {
    const r = await executeInEphemeralSandbox(sql);
    check(sql, r.success ? r.rows?.[0] : r.error, want);
  }

  const empty = await executeInEphemeralSandbox('SELECT emp_id, emp_name FROM employees WHERE emp_id = -1');
  check('zero rows keep columns', empty.columns, ['emp_id', 'emp_name']);
  const upsert = await executeInEphemeralSandbox(
    "INSERT INTO stock (item_code,item_name,category,qty,reorder_level) VALUES ('RM01','Pig Iron','Raw Material',100,3000) ON DUPLICATE KEY UPDATE qty = qty + VALUES(qty)",
    { verificationQuery: "SELECT qty FROM stock WHERE item_code='RM01'" }
  );
  check('ON DUPLICATE KEY UPDATE', upsert.rows ?? upsert.error, [[4300]]);
  const started = Date.now();
  const runaway = await executeInEphemeralSandbox('WITH RECURSIVE n AS (SELECT 1 x UNION ALL SELECT x+1 FROM n) SELECT * FROM n');
  check('recursive CTE blocked', runaway.success, false);
  const cross = await executeInEphemeralSandbox('SELECT COUNT(*) FROM orders a, orders b, orders c, employees d, employees e');
  check('cross join returns', cross.success, true);
  check('no hang', Date.now() - started < 8000, true);

  // ── SQL scoring ───────────────────────────────────────────────────────────
  const base = {
    category: 'mysql_practical', questionType: 'sql_query', correctAnswer: null, expectedStatementType: 'select',
    verificationQuery: null, expectedSchema: null, orderSensitive: false, acceptableFormulas: null, sampleGridData: null,
  };
  const sel = { ...base, expectedResultSet: JSON.stringify({ columns: ['part_code', 'total'], rows: [['P103', 9], ['P101', 11]] }) };
  const upd = {
    ...base, expectedStatementType: 'update', verificationQuery: "SELECT qty FROM stock WHERE item_code = 'CN01'",
    expectedResultSet: JSON.stringify({ columns: ['qty'], rows: [[90]] }),
  };
  const grade = async (q: Parameters<typeof gradeAnswer>[0], a: string) => {
    const g = await gradeAnswer(q, a);
    return g.needsManualReview ? 'review' : g.autoScore;
  };
  const src = "FROM rejections WHERE part_code IN ('P101','P103') GROUP BY part_code";
  check('select right', await grade(sel, `SELECT part_code, SUM(rej_qty) total ${src}`), 'pass');
  check('select right, other column order', await grade(sel, `SELECT SUM(rej_qty) total, part_code ${src}`), 'pass');
  check('select right, other alias', await grade(sel, `SELECT part_code, SUM(rej_qty) AS s ${src}`), 'pass');
  check('select wrong', await grade(sel, `SELECT part_code, COUNT(*) total ${src}`), 'fail');
  check('select blank', await grade(sel, '   '), 'fail');
  check('update right', await grade(upd, "UPDATE stock SET qty = qty + 50 WHERE item_code = 'CN01'"), 'pass');
  check('typed result for update', await grade(upd, 'SELECT 90 AS qty'), 'fail');
  check('unsupported MySQL', await grade(upd, "UPDATE stock s JOIN parts p ON 1=1 SET s.qty = 90 WHERE s.item_code='CN01'"), 'review');
  check('syntax error', await grade(sel, 'SELEC * FROM x'), 'fail');

  // ── Excel ─────────────────────────────────────────────────────────────────
  const grid = JSON.stringify({
    headers: ['A (Date)', 'B (Region)', 'C (Qty)', 'D (Rate)', 'E (Remark)'],
    rows: [
      ['2026-04-05', 'North', 10, 5, 'ok-1'],
      ['2026-04-20', 'South', 20, 7, 'ok-22'],
      ['2026-05-02', 'North', 30, 9, 'bad-3'],
      ['2026-05-09', 'East', 40, 4, ''],
    ],
  });
  const xl = (model: string, answer: string) => {
    const r = evaluateCandidateFormula(answer, JSON.stringify([model]), grid);
    return r.passed ? 'pass' : r.needsManualReview ? 'review' : 'fail';
  };
  const excel: [string, string, string][] = [
    ['=SUMIF(B2:B5,"North",C2:C5)', '=SUMPRODUCT((B2:B5="North")*C2:C5)', 'pass'],
    ['=SUMIF(B2:B5,"North",C2:C5)', '=SUMIFS(C:C,B:B,"north")', 'pass'],
    ['=SUMIF(B2:B5,"North",C2:C5)', '=40', 'review'],
    ['=SUMIF(B2:B5,"North",C2:C5)', '=C2+C4', 'review'],
    ['=SUMIF(B2:B5,"North",C2:C5)', '=SUMIF(B2:B5,"South",C2:C5)', 'fail'],
    ['=SUMIF(B2:B5,"North",C2:C5)', '=SUM(FILTER(C2:C5,B2:B5="North"))', 'review'],
    ['=INDEX(D2:D5,MATCH("South",B2:B5,0))', '=VLOOKUP("South",B2:D5,3,FALSE)', 'pass'],
    ['=INDEX(D2:D5,MATCH("South",B2:B5,0))', '=XLOOKUP("South",B2:B5,D2:D5)', 'pass'],
    ['=IF(C2>=20,"High",IF(C2>=10,"Mid","Low"))', '=IFS(C2>=20,"High",C2>=10,"Mid",TRUE,"Low")', 'pass'],
    ['=IF(C2>=20,"High","Low")', '=IF(C2<20,"Low","High")', 'pass'],
    ['=IF(C2>=20,"High","Low")', '=IF(C2<20,"High","Low")', 'fail'],
    ['=SUMPRODUCT(C2:C5,D2:D5)', '=C2*D2+C3*D3+C4*D4+C5*D5', 'pass'],
    ['=TEXT(A2,"dd-mm-yyyy")', '=TEXT(A2,"DD-MM-YYYY")', 'pass'],
    ['=TEXT(A2,"mmm-yy")', '=TEXT(A2,"mmm-yy"', 'pass'],
    ['=COUNTIFS(A2:A5,">="&DATE(2026,5,1),B2:B5,"North")', '=SUMPRODUCT((MONTH(A2:A5)=5)*(B2:B5="North"))', 'pass'],
    ['=RIGHT(E2,LEN(E2)-FIND("-",E2))', '=MID(E2,FIND("-",E2)+1,9)', 'pass'],
    ['=ROUND(AVERAGE(D2:D5),1)', '=ROUND(SUM(D2:D5)/COUNT(D2:D5);1)', 'pass'],
    ['=IFERROR(VLOOKUP("West",B2:C5,2,FALSE),"Not found")', '=IFNA(VLOOKUP("West",B2:C5,2,0),"Not found")', 'pass'],
    ['=EOMONTH(A2,0)', '=DATE(YEAR(A2),MONTH(A2)+1,0)', 'pass'],
    ['=MAX(C2:C5)', '=LARGE(C2:C5,1)', 'pass'],
    ['=MAX(C2:C5)', 'use the max function', 'review'],
  ];
  for (const [m, a, want] of excel) check(`${a}  vs  ${m}`, xl(m, a), want);

  // ── Test builder ──────────────────────────────────────────────────────────
  const pool = Array.from({ length: 30 }, (_, i) => ({
    id: `q${i}`, difficulty: ['easy', 'medium', 'hard'][i % 3], questionType: i < 12 ? 'short_answer' : 'mcq',
  }));
  const picked = chooseQuestions(pool, 8, 'mixed').map((id) => pool.find((p) => p.id === id)!);
  check('builder count', new Set(picked.map((p) => p.id)).size, 8);
  check('builder caps written answers', picked.filter((p) => p.questionType === 'short_answer').length <= 2, true);
  check('builder difficulty', chooseQuestions(pool, 5, 'hard').every((id) => pool.find((p) => p.id === id)!.difficulty === 'hard'), true);

  console.log(failed ? `\n${failed} check(s) FAILED` : 'All grading checks passed');
  process.exit(failed ? 1 : 0);
}
main();

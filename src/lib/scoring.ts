import { db } from '@/lib/db';
import { executeInEphemeralSandbox, QueryExecutionResult } from '@/lib/sandbox';
import { evaluateCandidateFormula } from '@/lib/excel-evaluator';

/**
 * Compares two 2D row arrays.
 * Supports order-sensitive or order-insensitive comparisons, and float tolerance.
 */
function compareRowArrays(candidateRows: any[][], expectedRows: any[][], orderSensitive: boolean): boolean {
  if (candidateRows.length !== expectedRows.length) return false;
  if (candidateRows.length === 0) return true;

  const normalizeRow = (row: any[]) =>
    row.map((cell) => {
      if (cell === null || cell === undefined) return 'NULL';
      const num = Number(cell);
      if (!isNaN(num) && typeof cell !== 'boolean') {
        // Round floats to 2 decimal places for comparison tolerance
        return Number(num.toFixed(2));
      }
      return String(cell).trim().toLowerCase();
    });

  const normCandidate = candidateRows.map(normalizeRow);
  const normExpected = expectedRows.map(normalizeRow);

  if (orderSensitive) {
    for (let i = 0; i < normCandidate.length; i++) {
      const cRow = normCandidate[i];
      const eRow = normExpected[i];
      if (cRow.length !== eRow.length) return false;
      for (let j = 0; j < cRow.length; j++) {
        if (cRow[j] !== eRow[j]) return false;
      }
    }
    return true;
  } else {
    // Sort rows lexicographically
    const serialize = (r: any[]) => JSON.stringify(r);
    const sortedCandidate = [...normCandidate].map(serialize).sort();
    const sortedExpected = [...normExpected].map(serialize).sort();

    for (let i = 0; i < sortedCandidate.length; i++) {
      if (sortedCandidate[i] !== sortedExpected[i]) return false;
    }
    return true;
  }
}

/**
 * Scores a candidate's practical SQL query.
 */
export async function scoreSqlQuery(
  candidateSql: string | null | undefined,
  question: {
    expectedResultSet?: string | null;
    expectedStatementType?: string | null;
    verificationQuery?: string | null;
    expectedSchema?: string | null;
    orderSensitive?: boolean;
  }
): Promise<{ score: 'pass' | 'fail'; queryResult: QueryExecutionResult; details?: string }> {
  if (!candidateSql || !candidateSql.trim()) {
    return {
      score: 'fail',
      queryResult: { success: false, error: 'No query submitted' },
      details: 'Query was empty',
    };
  }

  // Execute candidate query against disposable in-memory SQLite clone
  const execResult = await executeInEphemeralSandbox(candidateSql, {
    verificationQuery: question.verificationQuery,
  });

  if (!execResult.success) {
    return {
      score: 'fail',
      queryResult: execResult,
      details: `Execution error: ${execResult.error}`,
    };
  }

  // DDL (CREATE TABLE / ALTER TABLE)
  if (execResult.statementType === 'create' || execResult.statementType === 'alter') {
    if (question.expectedSchema) {
      try {
        const expectedCols = JSON.parse(question.expectedSchema);
        if (Array.isArray(expectedCols) && execResult.tableSchema) {
          const actualColNames = execResult.tableSchema.map((c) => c.name.toLowerCase());
          const allFound = expectedCols.every((ec: any) =>
            actualColNames.includes((ec.name || ec).toLowerCase())
          );
          return {
            score: allFound ? 'pass' : 'fail',
            queryResult: execResult,
            details: allFound ? 'Table schema matched' : 'Table columns did not match expected schema',
          };
        }
      } catch {
        // fallback
      }
    }
    return { score: 'pass', queryResult: execResult, details: 'DDL statement executed successfully' };
  }

  // SELECT or DML with verification rows
  if (question.expectedResultSet) {
    try {
      const expected = JSON.parse(question.expectedResultSet);
      const expectedCols: string[] = (expected.columns || []).map((c: string) => c.toLowerCase());
      const expectedRows: any[][] = expected.rows || [];

      const actualCols: string[] = (execResult.columns || []).map((c: string) => c.toLowerCase());
      const actualRows: any[][] = execResult.rows || [];

      // Column count / names check (if columns specified)
      if (expectedCols.length > 0) {
        if (actualCols.length !== expectedCols.length) {
          return {
            score: 'fail',
            queryResult: execResult,
            details: `Column count mismatch: expected ${expectedCols.length} columns, got ${actualCols.length}`,
          };
        }
      }

      // Row values comparison
      const rowsMatch = compareRowArrays(actualRows, expectedRows, !!question.orderSensitive);

      return {
        score: rowsMatch ? 'pass' : 'fail',
        queryResult: execResult,
        details: rowsMatch ? 'Result set matches expected output' : 'Returned data rows do not match expected output',
      };
    } catch (e: any) {
      return {
        score: 'fail',
        queryResult: execResult,
        details: `Error parsing expected result set: ${e.message}`,
      };
    }
  }

  return { score: 'pass', queryResult: execResult };
}

/**
 * Scores an entire candidate session upon submission.
 */
export async function scoreSession(sessionId: string) {
  const responses = await db.candidateResponse.findMany({
    where: { sessionId },
    include: { question: true },
  });

  for (const resp of responses) {
    const q = resp.question;
    let autoScore: 'pass' | 'fail' | null = null;
    let needsManualReview = false;
    let queryOutput = resp.queryOutput;

    if (q.questionType === 'mcq') {
      if (resp.answer && q.correctAnswer) {
        autoScore =
          resp.answer.trim().toLowerCase() === q.correctAnswer.trim().toLowerCase()
            ? 'pass'
            : 'fail';
      } else {
        autoScore = 'fail';
      }
    } else if (q.questionType === 'short_answer') {
      // Free-text theory questions always routed to manual grading
      needsManualReview = true;
      autoScore = null;
    } else if (q.category === 'mysql_practical') {
      // Score Practical MySQL query
      const sqlScore = await scoreSqlQuery(resp.answer, {
        expectedResultSet: q.expectedResultSet,
        expectedStatementType: q.expectedStatementType,
        verificationQuery: q.verificationQuery,
        expectedSchema: q.expectedSchema,
        orderSensitive: q.orderSensitive,
      });

      autoScore = sqlScore.score;
      queryOutput = JSON.stringify(sqlScore.queryResult);
      needsManualReview = false;
    } else if (q.category === 'excel_formula') {
      // Score Excel formula
      const excelScore = evaluateCandidateFormula(
        resp.answer,
        q.acceptableFormulas,
        q.sampleGridData
      );

      if (excelScore.passed) {
        autoScore = 'pass';
        needsManualReview = false;
      } else if (excelScore.needsManualReview) {
        autoScore = null;
        needsManualReview = true;
      } else {
        autoScore = 'fail';
        needsManualReview = false;
      }
    }

    await db.candidateResponse.update({
      where: { id: resp.id },
      data: {
        isAutoGraded: autoScore !== null,
        autoScore,
        needsManualReview,
        queryOutput,
      },
    });
  }
}

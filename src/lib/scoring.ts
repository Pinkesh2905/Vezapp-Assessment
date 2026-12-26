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
      if (!isNaN(num) && typeof cell !== 'boolean' && String(cell).trim() !== '') {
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
 * If the candidate returned the right columns in a different order, put them in the expected order.
 * Returns null when the column names are not the same set.
 */
function reorderColumns(rows: any[][], actualCols: string[], expectedCols: string[]): any[][] | null {
  if (new Set(actualCols).size !== actualCols.length) return null;
  const idx = expectedCols.map((c) => actualCols.indexOf(c));
  return idx.includes(-1) ? null : rows.map((r) => idx.map((i) => r[i]));
}

/**
 * Scores a candidate's practical SQL query.
 * 'review' = valid MySQL that the SQLite sandbox cannot run, so a human must decide.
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
): Promise<{ score: 'pass' | 'fail' | 'review'; queryResult: QueryExecutionResult; details?: string }> {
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
      score: execResult.unsupported ? 'review' : 'fail',
      queryResult: execResult,
      details: `Execution error: ${execResult.error}`,
    };
  }

  // The answer must be the kind of statement that was asked for. Without this check a plain SELECT
  // that types out the expected rows would pass an UPDATE question.
  const wanted = question.expectedStatementType || 'select';
  if (execResult.statementType !== wanted) {
    return {
      score: 'fail',
      queryResult: execResult,
      details: `Expected a ${wanted.toUpperCase()} statement, got ${(execResult.statementType || 'other').toUpperCase()}`,
    };
  }

  // DDL (CREATE TABLE / ALTER TABLE)
  if (execResult.statementType === 'create' || execResult.statementType === 'alter') {
    if (question.expectedSchema) {
      try {
        const expectedCols = typeof question.expectedSchema === 'string' ? JSON.parse(question.expectedSchema) : question.expectedSchema;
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
      const reordered = reorderColumns(actualRows, actualCols, expectedCols);
      const rowsMatch =
        compareRowArrays(actualRows, expectedRows, !!question.orderSensitive) ||
        (reordered !== null && compareRowArrays(reordered, expectedRows, !!question.orderSensitive));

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

type GradableQuestion = {
  category: string;
  questionType: string;
  correctAnswer: string | null;
  expectedResultSet: string | null;
  expectedStatementType: string | null;
  verificationQuery: string | null;
  expectedSchema: string | null;
  orderSensitive: boolean;
  acceptableFormulas: string | null;
  sampleGridData: string | null;
};

export interface Grade {
  autoScore: 'pass' | 'fail' | null;
  needsManualReview: boolean;
  queryOutput?: string | null;
}

/** Grades one answer. Blank answers always fail and never land in the manual grading queue. */
export async function gradeAnswer(q: GradableQuestion, answer: string | null | undefined): Promise<Grade> {
  if (!answer || !answer.trim()) return { autoScore: 'fail', needsManualReview: false };

  if (q.questionType === 'mcq') {
    const norm = (v: string | null) => (v || '').trim().toLowerCase();
    return { autoScore: q.correctAnswer && norm(answer) === norm(q.correctAnswer) ? 'pass' : 'fail', needsManualReview: false };
  }

  if (q.category === 'mysql_practical') {
    const sql = await scoreSqlQuery(answer, q);
    return {
      autoScore: sql.score === 'review' ? null : sql.score,
      needsManualReview: sql.score === 'review',
      queryOutput: JSON.stringify({ ...sql.queryResult, gradeNote: sql.details }),
    };
  }

  if (q.category === 'excel_formula') {
    const excel = evaluateCandidateFormula(answer, q.acceptableFormulas, q.sampleGridData);
    return {
      autoScore: excel.passed ? 'pass' : excel.needsManualReview ? null : 'fail',
      needsManualReview: excel.needsManualReview,
      queryOutput: JSON.stringify({ success: true, gradeNote: excel.reason }),
    };
  }

  // Free-text answers are always graded by a person
  return { autoScore: null, needsManualReview: true };
}

/**
 * Scores an entire candidate session upon submission.
 */
export async function scoreSession(sessionId: string) {
  const responses = await db.candidateResponse.findMany({
    where: { sessionId },
    include: { question: true },
  });

  const graded = await Promise.all(
    responses.map(async (resp) => {
      try {
        return { id: resp.id, grade: await gradeAnswer(resp.question, resp.answer) };
      } catch (err) {
        // One broken question must not leave the rest of the test unscored
        console.error('Auto-scoring failed for response', resp.id, err);
        return { id: resp.id, grade: { autoScore: null, needsManualReview: true } as Grade };
      }
    })
  );

  // Each write is a trip to the database. Answers with the same mark and no query result share one trip.
  const groups = new Map<string, { ids: string[]; grade: Grade }>();
  for (const { id, grade } of graded) {
    const key = grade.queryOutput === undefined ? `${grade.autoScore}|${grade.needsManualReview}` : id;
    const group = groups.get(key) ?? { ids: [], grade };
    group.ids.push(id);
    groups.set(key, group);
  }
  await Promise.all(
    [...groups.values()].map(({ ids, grade }) =>
      db.candidateResponse.updateMany({
        where: { id: { in: ids } },
        data: {
          isAutoGraded: grade.autoScore !== null,
          autoScore: grade.autoScore,
          needsManualReview: grade.needsManualReview,
          ...(grade.queryOutput !== undefined ? { queryOutput: grade.queryOutput } : {}),
        },
      })
    )
  );
}

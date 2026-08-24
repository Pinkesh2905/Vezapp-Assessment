/**
 * Excel Formula Evaluator and Pattern Matcher
 * 
 * Strict Scope: Exactly 7 Approved Functions:
 * 1. SUM
 * 2. AVERAGE
 * 3. COUNT
 * 4. MAX
 * 5. MIN
 * 6. IF
 * 7. VLOOKUP
 * 
 * Any function outside this approved list (e.g., FORECAST.ETS, XLOOKUP, INDEX, MATCH)
 * strictly falls through to needsManualReview = true with NO auto-scoring.
 */

export const APPROVED_EXCEL_FUNCTIONS = [
  'SUM',
  'AVERAGE',
  'COUNT',
  'MAX',
  'MIN',
  'IF',
  'VLOOKUP',
] as const;

export interface ExcelEvaluationResult {
  passed: boolean;
  needsManualReview: boolean;
  evaluatedValue?: any;
  matchedPattern?: string;
  reason?: string;
}

/**
 * Normalizes an Excel formula string for robust pattern comparison.
 * Handles:
 * - Leading '=' removal
 * - Whitespace removal around parentheses, commas, operators, colons
 * - Uppercasing function names, cell references (A1, B2:B10), and booleans (TRUE, FALSE)
 * - Converting absolute references ($A$1 -> A1, $B$2:$B$10 -> B2:B10, $B2:B$10 -> B2:B10)
 * - Standardizing quotes (" vs ')
 * - Stripping trailing commas before closing parentheses (e.g. SUM(B2:B10,) -> SUM(B2:B10))
 */
export function normalizeFormula(formula: string): string {
  if (!formula) return '';
  let clean = formula.trim();

  // 1. Remove leading '='
  if (clean.startsWith('=')) {
    clean = clean.substring(1).trim();
  }

  // 2. Normalize single quotes to double quotes for strings
  clean = clean.replace(/'([^']*)'/g, '"$1"');

  // 3. Remove absolute reference dollar signs ($A$1 -> A1, $B$2:$B$10 -> B2:B10, $B2:B$10 -> B2:B10)
  clean = clean.replace(/\$([A-Za-z]+)\$([0-9]+)/g, '$1$2');
  clean = clean.replace(/\$([A-Za-z]+)([0-9]+)/g, '$1$2');
  clean = clean.replace(/([A-Za-z]+)\$([0-9]+)/g, '$1$2');

  // 4. Protect string literals during uppercasing
  const stringLiterals: string[] = [];
  clean = clean.replace(/"([^"]*)"/g, (_, str) => {
    stringLiterals.push(`"${str}"`);
    return `__STR_${stringLiterals.length - 1}__`;
  });

  // 5. Uppercase all unquoted tokens
  clean = clean.toUpperCase();

  // 6. Remove whitespace around syntax delimiters
  clean = clean.replace(/\s*([,():+\-*/<>=!&])\s*/g, '$1');

  // 7. Remove any trailing comma inside parentheses
  clean = clean.replace(/,\s*\)/g, ')');

  // 8. Restore string literals
  clean = clean.replace(/__STR_(\d+)__/g, (_, idx) => stringLiterals[Number(idx)]);

  return clean.trim();
}

/**
 * Extracts the primary function name from a formula (e.g. "=SUM(B2:B10)" -> "SUM").
 */
export function extractFunctionName(formula: string): string | null {
  const normalized = normalizeFormula(formula);
  const match = normalized.match(/^([A-Z_][A-Z0-9_.]*)\s*\(/);
  return match ? match[1] : null;
}

/**
 * Checks whether the formula uses only functions in the approved 7-function scope.
 */
export function isApprovedFunction(functionName: string | null): boolean {
  if (!functionName) return false;
  return APPROVED_EXCEL_FUNCTIONS.includes(functionName as any);
}

/**
 * Parses grid cell reference (e.g. "B2") into 0-indexed row & column for the sample grid.
 */
function parseCellCoord(coord: string): { row: number; col: number } | null {
  const match = coord.toUpperCase().match(/^([A-Z]+)([0-9]+)$/);
  if (!match) return null;
  const colLetter = match[1];
  const rowNum = parseInt(match[2], 10);

  let col = 0;
  for (let i = 0; i < colLetter.length; i++) {
    col = col * 26 + (colLetter.charCodeAt(i) - 64);
  }
  col -= 1;

  // Grid rows are 1-indexed in Excel (row 1 is header, row 2 is data index 0)
  const row = rowNum - 2;
  return { row, col };
}

/**
 * Extracts range of values from grid data (e.g. "B2:B6").
 */
function getRangeValues(rangeStr: string, gridRows: any[][]): any[] {
  const parts = rangeStr.split(':');
  if (parts.length === 1) {
    const c = parseCellCoord(parts[0]);
    if (c && gridRows[c.row] && gridRows[c.row][c.col] !== undefined) {
      return [gridRows[c.row][c.col]];
    }
    return [];
  }

  const start = parseCellCoord(parts[0]);
  const end = parseCellCoord(parts[1]);
  if (!start || !end) return [];

  const values: any[] = [];
  const minRow = Math.min(start.row, end.row);
  const maxRow = Math.max(start.row, end.row);
  const minCol = Math.min(start.col, end.col);
  const maxCol = Math.max(start.col, end.col);

  for (let r = minRow; r <= maxRow; r++) {
    if (gridRows[r]) {
      for (let c = minCol; c <= maxCol; c++) {
        if (gridRows[r][c] !== undefined) {
          values.push(gridRows[r][c]);
        }
      }
    }
  }
  return values;
}

/**
 * Evaluates the 7 approved basic functions against sample grid data.
 */
export function evaluateBasicFormula(normalizedFormula: string, gridRows: any[][]): any | null {
  try {
    // 1. SUM(range)
    const sumMatch = normalizedFormula.match(/^SUM\(([A-Z0-9:]+)\)$/i);
    if (sumMatch) {
      const vals = getRangeValues(sumMatch[1], gridRows).map(Number).filter((v) => !isNaN(v));
      return vals.reduce((a, b) => a + b, 0);
    }

    // 2. AVERAGE(range)
    const avgMatch = normalizedFormula.match(/^AVERAGE\(([A-Z0-9:]+)\)$/i);
    if (avgMatch) {
      const vals = getRangeValues(avgMatch[1], gridRows).map(Number).filter((v) => !isNaN(v));
      return vals.length > 0 ? vals.reduce((a, b) => a + b, 0) / vals.length : 0;
    }

    // 3. COUNT(range)
    const countMatch = normalizedFormula.match(/^COUNT\(([A-Z0-9:]+)\)$/i);
    if (countMatch) {
      const vals = getRangeValues(countMatch[1], gridRows).map(Number).filter((v) => !isNaN(v));
      return vals.length;
    }

    // 4. MAX(range)
    const maxMatch = normalizedFormula.match(/^MAX\(([A-Z0-9:]+)\)$/i);
    if (maxMatch) {
      const vals = getRangeValues(maxMatch[1], gridRows).map(Number).filter((v) => !isNaN(v));
      return vals.length > 0 ? Math.max(...vals) : 0;
    }

    // 5. MIN(range)
    const minMatch = normalizedFormula.match(/^MIN\(([A-Z0-9:]+)\)$/i);
    if (minMatch) {
      const vals = getRangeValues(minMatch[1], gridRows).map(Number).filter((v) => !isNaN(v));
      return vals.length > 0 ? Math.min(...vals) : 0;
    }

    // 6. IF(cond, trueVal, falseVal)
    const ifMatch = normalizedFormula.match(/^IF\((.+?),([^,]+),([^,]+)\)$/i);
    if (ifMatch) {
      const cond = ifMatch[1];
      const trueVal = ifMatch[2].replace(/^"|"$/g, '');
      const falseVal = ifMatch[3].replace(/^"|"$/g, '');
      return { type: 'if_statement', cond, trueVal, falseVal };
    }

    // 7. VLOOKUP(lookupVal, tableRange, colIdx, [exactMatch])
    const vlookupMatch = normalizedFormula.match(/^VLOOKUP\((.+?),([A-Z0-9:]+),([0-9]+)(?:,(FALSE|TRUE|0|1))?\)$/i);
    if (vlookupMatch) {
      const lookupVal = vlookupMatch[1].replace(/^"|"$/g, '');
      const tableRange = vlookupMatch[2];
      const colIdx = parseInt(vlookupMatch[3], 10);
      const isExact = vlookupMatch[4] === 'FALSE' || vlookupMatch[4] === '0' || !vlookupMatch[4];

      const parts = tableRange.split(':');
      if (parts.length === 2) {
        const start = parseCellCoord(parts[0]);
        const end = parseCellCoord(parts[1]);
        if (start && end) {
          const minRow = Math.min(start.row, end.row);
          const maxRow = Math.max(start.row, end.row);
          const lookupCol = start.col;
          const targetCol = start.col + (colIdx - 1);

          for (let r = minRow; r <= maxRow; r++) {
            if (gridRows[r]) {
              const cellVal = String(gridRows[r][lookupCol]).trim().toLowerCase();
              const searchVal = lookupVal.trim().toLowerCase();
              if (cellVal === searchVal) {
                return gridRows[r][targetCol] !== undefined ? gridRows[r][targetCol] : null;
              }
            }
          }
        }
      }
      return { type: 'vlookup_statement', lookupVal, tableRange, colIdx, isExact };
    }

    return null;
  } catch {
    return null;
  }
}

/**
 * Validates candidate Excel formula against acceptable patterns and evaluation logic.
 */
export function evaluateCandidateFormula(
  candidateFormula: string | null | undefined,
  acceptablePatternsJson?: string | null,
  sampleGridDataJson?: string | null
): ExcelEvaluationResult {
  if (!candidateFormula || !candidateFormula.trim()) {
    return { passed: false, needsManualReview: false, reason: 'Empty formula submitted' };
  }

  const normalizedCandidate = normalizeFormula(candidateFormula);
  const functionName = extractFunctionName(candidateFormula);

  // 1. SCOPE GUARD: If the formula uses a function outside the 7 approved functions,
  // it MUST route directly to needsManualReview = true (no partial scoring or false evaluation).
  if (functionName && !isApprovedFunction(functionName)) {
    return {
      passed: false,
      needsManualReview: true,
      reason: `Function '${functionName}' is outside the 7 auto-evaluated functions (SUM, AVERAGE, COUNT, MAX, MIN, IF, VLOOKUP). Routed to interviewer for manual grading.`,
    };
  }

  // 2. Check against acceptable patterns list
  let acceptableList: string[] = [];
  if (acceptablePatternsJson) {
    try {
      const parsed = JSON.parse(acceptablePatternsJson);
      if (Array.isArray(parsed)) {
        acceptableList = parsed.map((p) => normalizeFormula(p));
      }
    } catch {
      // ignore
    }
  }

  for (const pattern of acceptableList) {
    if (normalizedCandidate === pattern) {
      return {
        passed: true,
        needsManualReview: false,
        matchedPattern: pattern,
        reason: 'Matched acceptable formula pattern',
      };
    }
  }

  // 3. Grid-based output evaluation if sample grid data is available
  if (sampleGridDataJson) {
    try {
      const grid = JSON.parse(sampleGridDataJson);
      const gridRows = grid.rows || [];

      // Calculate expected values for all acceptable patterns
      let matchedAnyExpected = false;
      let evaluatedCandidateVal: any = null;

      for (const pattern of acceptableList) {
        const expectedVal = evaluateBasicFormula(pattern, gridRows);
        const candidateVal = evaluateBasicFormula(normalizedCandidate, gridRows);
        evaluatedCandidateVal = candidateVal;

        if (expectedVal !== null && candidateVal !== null) {
          if (JSON.stringify(expectedVal) === JSON.stringify(candidateVal)) {
            matchedAnyExpected = true;
            return {
              passed: true,
              needsManualReview: false,
              evaluatedValue: candidateVal,
              reason: 'Formula evaluated to the correct expected output',
            };
          }
        }
      }

      // If formula evaluated cleanly with an approved function, but produced an INCORRECT result
      if (evaluatedCandidateVal !== null && !matchedAnyExpected) {
        return {
          passed: false,
          needsManualReview: false,
          evaluatedValue: evaluatedCandidateVal,
          reason: 'Formula evaluated to an incorrect output / wrong range or criteria.',
        };
      }
    } catch {
      // ignore eval error
    }
  }

  // 4. Fallback: If syntax cannot be parsed or matched, flag for human manual review
  return {
    passed: false,
    needsManualReview: true,
    reason: 'Formula syntax did not match standard patterns; routed to interviewer for manual grading.',
  };
}

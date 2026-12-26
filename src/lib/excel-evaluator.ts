/**
 * Excel formula grading.
 *
 * 1. Same text as an accepted formula (ignoring spaces, $ and case)        → pass
 * 2. Otherwise calculate the candidate formula and the model formula on the
 *    sample grid AND on shuffled copies of it:
 *      same everywhere                                                     → pass
 *      right on the sample, different on the copies (typed-in result etc.) → manual review
 *      different on the sample                                             → fail
 * 3. Anything the engine cannot calculate                                  → manual review
 */
import { calculate, gridToSheet, gridVariants, isExcelError, sameValue, showValue, UnsupportedFormula, type Grid } from '@/lib/excel-engine';

export interface ExcelEvaluationResult {
  passed: boolean;
  needsManualReview: boolean;
  evaluatedValue?: string;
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

function parseJson<T>(json?: string | null): T | null {
  if (!json) return null;
  try {
    return JSON.parse(json) as T;
  } catch {
    return null;
  }
}

/**
 * Validates a candidate's Excel formula against the accepted formulas and the sample grid.
 */
export function evaluateCandidateFormula(
  candidateFormula: string | null | undefined,
  acceptablePatternsJson?: string | null,
  sampleGridDataJson?: string | null
): ExcelEvaluationResult {
  if (!candidateFormula || !candidateFormula.trim()) {
    return { passed: false, needsManualReview: false, reason: 'Empty formula submitted' };
  }

  const parsed = parseJson<string[]>(acceptablePatternsJson);
  const accepted = Array.isArray(parsed) ? parsed.filter((p) => typeof p === 'string' && p.trim()) : [];
  const normalizedCandidate = normalizeFormula(candidateFormula);

  const match = accepted.find((p) => normalizeFormula(p) === normalizedCandidate);
  if (match) {
    return { passed: true, needsManualReview: false, matchedPattern: match, reason: 'Matches an accepted formula' };
  }

  const review = (reason: string, evaluatedValue?: string): ExcelEvaluationResult => ({
    passed: false,
    needsManualReview: true,
    evaluatedValue,
    reason,
  });

  const grid = parseJson<Grid>(sampleGridDataJson);
  if (!grid?.rows || !grid.headers || accepted.length === 0) {
    return review('No sample grid or model formula to check against');
  }

  // First accepted formula that gives a real value on the sample grid is the model answer
  const sheet = gridToSheet(grid);
  const model = accepted.find((p) => {
    try {
      return !isExcelError(calculate(p, sheet));
    } catch {
      return false;
    }
  });
  if (!model) return review('Model formula could not be calculated on the sample grid');

  try {
    const expected = calculate(model, sheet);
    const actual = calculate(candidateFormula, sheet);
    const shown = showValue(actual);
    if (!sameValue(expected, actual)) {
      return {
        passed: false,
        needsManualReview: false,
        evaluatedValue: shown,
        reason: `Formula gives ${shown}, expected ${showValue(expected)}`,
      };
    }
    const general = gridVariants(grid).every((v) => {
      const s = gridToSheet(v);
      return sameValue(calculate(model, s), calculate(candidateFormula, s));
    });
    return general
      ? { passed: true, needsManualReview: false, evaluatedValue: shown, reason: `Formula gives the expected result (${shown})` }
      : review(`Gives the right result (${shown}) on the sample, but a different one when the data changes. Check for typed-in values or a wrong range.`, shown);
  } catch (e) {
    return review(e instanceof UnsupportedFormula ? `Could not calculate automatically: ${e.message}` : 'Could not calculate automatically');
  }
}

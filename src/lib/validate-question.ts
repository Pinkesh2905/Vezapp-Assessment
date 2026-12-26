import { CATEGORY_IDS } from '@/config/categories';

/** Catches questions that no candidate could ever get right. Returns an error message or null. */
export function validateQuestion(q: any): string | null {
  if (!q.category || !q.questionType || !q.difficulty || !String(q.questionText || '').trim()) {
    return 'Category, question type, difficulty, and question text are required';
  }
  if (!CATEGORY_IDS.includes(q.category)) return 'Unknown category';
  if (!['easy', 'medium', 'hard'].includes(q.difficulty)) return 'Unknown difficulty';

  const parse = (v: unknown) => {
    if (typeof v !== 'string') return v;
    try {
      return JSON.parse(v);
    } catch {
      return null;
    }
  };

  if (q.questionType === 'mcq') {
    const options = parse(q.options);
    if (!Array.isArray(options) || options.length < 2) return 'A multiple choice question needs at least 2 options';
    const clean = options.map((o: unknown) => String(o).trim().toLowerCase());
    if (clean.some((o) => !o)) return 'Options cannot be empty';
    if (new Set(clean).size !== clean.length) return 'Two options are the same';
    if (!clean.includes(String(q.correctAnswer || '').trim().toLowerCase())) return 'Mark one option as the correct answer';
  }
  if (q.questionType === 'sql_query') {
    const type = q.expectedStatementType || 'select';
    if (['select', 'insert', 'update', 'delete'].includes(type) && !q.expectedResultSet) return 'Enter the expected result rows';
    if (['insert', 'update', 'delete'].includes(type) && !q.verificationQuery) return 'Enter the verification SELECT query';
  }
  if (q.questionType === 'formula') {
    const formulas = parse(q.acceptableFormulas);
    if (!Array.isArray(formulas) || !formulas.some((f: unknown) => String(f).trim())) return 'Enter at least one accepted formula';
  }
  return null;
}

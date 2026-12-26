'use client';

import React, { useState } from 'react';
import { clsx } from 'clsx';
import { Button } from '@/components/ui/Button';
import { DataTable } from '@/components/ui/DataTable';
import { Input } from '@/components/ui/Input';
import { ErrorNote } from '@/components/ui/States';
import { ExcelGrid } from '@/components/test/ExcelGrid';
import { InlineCode } from '@/components/test/QuestionText';
import { adminFetch } from '@/lib/admin-fetch';

function parse<T>(json?: string | null): T | null {
  try {
    return json ? (JSON.parse(json) as T) : null;
  } catch {
    return null;
  }
}

const Label: React.FC<{ children: React.ReactNode }> = ({ children }) => <h4 className="mb-1.5 text-sm font-semibold text-gray-950">{children}</h4>;
const Code: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <pre className="rounded-md border border-gray-200 bg-gray-50 px-3 py-2.5 font-mono text-[13px] leading-relaxed text-gray-950 whitespace-pre-wrap break-words">{children}</pre>
);

type Output = { success?: boolean; error?: string; columns?: string[]; rows?: unknown[][]; message?: string; gradeNote?: string };

/** The candidate's answer next to the right one, for one question */
export const AnswerReview: React.FC<{ question: any; response?: any }> = ({ question: q, response }) => {
  const answer: string = response?.answer?.trim() ?? '';
  const output = parse<Output>(response?.queryOutput);
  const options = q.questionType === 'mcq' ? parse<string[]>(q.options) : null;
  const expected = parse<{ columns: string[]; rows: unknown[][] }>(q.expectedResultSet);
  const schema = parse<{ name: string; type: string }[]>(q.expectedSchema);
  const formulas = parse<string[]>(q.acceptableFormulas);
  const grid = parse<{ headers: string[]; rows: any[][] }>(q.sampleGridData);
  const isCode = q.questionType === 'sql_query' || q.questionType === 'formula';
  const same = (a: string, b?: string | null) => a.trim().toLowerCase() === (b ?? '').trim().toLowerCase();

  if (options) {
    return (
      <div>
        <ul className="space-y-1.5 text-sm">
          {options.map((o, i) => {
            const chosen = answer !== '' && same(o, answer);
            const correct = same(o, q.correctAnswer);
            return (
              <li key={i} className={clsx('flex flex-wrap items-baseline justify-between gap-x-4 gap-y-0.5 rounded-md border px-3 py-2', correct ? 'border-correct/40 bg-correct-tint' : chosen ? 'border-wrong/40 bg-wrong-tint' : 'border-gray-200')}>
                <span className="min-w-0 text-gray-900 whitespace-pre-line break-words"><InlineCode text={o} /></span>
                {(chosen || correct) && (
                  <span className={clsx('text-xs font-semibold', correct ? 'text-correct' : 'text-wrong')}>
                    {chosen && correct ? 'Chosen, correct' : chosen ? 'Chosen' : 'Correct answer'}
                  </span>
                )}
              </li>
            );
          })}
        </ul>
        {!answer && <p className="mt-2 text-sm text-gray-500">The candidate chose nothing.</p>}
        {q.explanation && <p className="mt-3 text-sm text-gray-600 whitespace-pre-line">{q.explanation}</p>}
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {grid && <ExcelGrid data={grid} />}
      <div className="grid gap-5 lg:grid-cols-2 [&>div]:min-w-0">
        <div className="space-y-3">
          <div>
            <Label>Candidate&apos;s answer</Label>
            {!answer ? (
              <p className="text-sm text-gray-500">Nothing was written.</p>
            ) : isCode ? (
              <Code>{answer}</Code>
            ) : (
              <p className="text-sm leading-relaxed text-gray-950 whitespace-pre-wrap break-words">{answer}</p>
            )}
          </div>
          {answer && output?.gradeNote && <p className="text-sm text-gray-600">Automatic check: {output.gradeNote}</p>}
          {output?.success && output.columns && output.columns.length > 0 && (
            <div>
              <Label>What the query returned</Label>
              <DataTable columns={output.columns} rows={output.rows ?? []} />
            </div>
          )}
        </div>

        <div className="space-y-3">
          {q.correctAnswer && (
            <div>
              <Label>{isCode ? 'One right answer' : 'What a good answer says'}</Label>
              {isCode ? <Code>{q.correctAnswer}</Code> : <p className="text-sm leading-relaxed text-gray-800 whitespace-pre-line">{q.correctAnswer}</p>}
            </div>
          )}
          {formulas && formulas.length > 0 && (
            <div>
              <Label>Accepted {formulas.length === 1 ? 'formula' : 'formulas'}</Label>
              <Code>{formulas.join('\n')}</Code>
            </div>
          )}
          {expected?.columns && (
            <div>
              <Label>Expected result</Label>
              <DataTable columns={expected.columns} rows={expected.rows ?? []} />
            </div>
          )}
          {Array.isArray(schema) && (
            <div>
              <Label>Expected columns</Label>
              <DataTable columns={['Column', 'Type']} rows={schema.map((c) => [c.name ?? String(c), c.type ?? ''])} />
            </div>
          )}
          {q.explanation && <p className="text-sm text-gray-600 whitespace-pre-line">{q.explanation}</p>}
        </div>
      </div>
    </div>
  );
};

const GRADES = [
  { value: 'pass', label: 'Full marks' },
  { value: 'partial', label: 'Half marks' },
  { value: 'fail', label: 'No marks' },
];

/** Three big buttons, an optional note, and Save */
export const GradeForm: React.FC<{ response: any; onSaved: (updated: any) => void }> = ({ response, onSaved }) => {
  const [grade, setGrade] = useState<string>(response.manualScore ?? '');
  const [notes, setNotes] = useState<string>(response.manualNotes ?? '');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const save = async (manualScore: string | null) => {
    setSaving(true);
    setError('');
    try {
      const res = await adminFetch('/api/grading', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ responseId: response.id, manualScore, manualNotes: notes }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error();
      setGrade(manualScore ?? '');
      onSaved(data.response);
    } catch {
      setError('The mark was not saved. Check your internet and try again.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-3">
      <div role="radiogroup" aria-label="Mark for this answer" className="grid grid-cols-3 gap-2 sm:max-w-md">
        {GRADES.map((g) => (
          <button
            key={g.value}
            type="button"
            role="radio"
            aria-checked={grade === g.value}
            onClick={() => setGrade(g.value)}
            className={clsx(
              'min-h-11 rounded-md border px-2 text-sm font-semibold transition-colors duration-100',
              grade === g.value ? 'border-gray-900 bg-gray-900 text-white' : 'border-gray-300 bg-white text-gray-800 hover:border-gray-500 active:bg-gray-100'
            )}
          >
            {g.label}
          </button>
        ))}
      </div>
      <div className="flex flex-col gap-2 sm:flex-row">
        <Input aria-label="Your note" placeholder="Note for yourself (optional)" value={notes} onChange={(e) => setNotes(e.target.value)} />
        <Button onClick={() => save(grade)} disabled={!grade} isLoading={saving}>Save mark</Button>
        {response.manualScore && response.autoScore && (
          <Button variant="ghost" onClick={() => save(null)} disabled={saving}>Use automatic mark</Button>
        )}
      </div>
      {error && <ErrorNote>{error}</ErrorNote>}
    </div>
  );
};

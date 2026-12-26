'use client';

import React, { useState, useRef } from 'react';
import CodeMirror, { EditorView } from '@uiw/react-codemirror';
import { sql, MySQL } from '@codemirror/lang-sql';
import { Button } from '@/components/ui/Button';
import { SqlResultTable } from './SqlResultTable';
import { ErrorNote } from '@/components/ui/States';
import { ChevronDown, Play } from 'lucide-react';
import { SANDBOX_TABLES, tablesForQuestion } from '@/config/sandbox-tables';
import { QuestionText } from './QuestionText';
import type { QueryExecutionResult } from '@/types/sandbox';

interface SqlEditorProps {
  questionId: string;
  accessCode: string;
  questionText: string;
  schemaReference?: string | null;
  initialQuery?: string;
  initialOutput?: QueryExecutionResult | null;
  initialRunCount?: number;
  onQueryChange: (query: string) => void;
  onResult: (output: QueryExecutionResult, runCount: number) => void;
}

/** Real MySQL highlighting, with table and column names in the auto-complete list */
const editorExtensions = [
  EditorView.lineWrapping,
  sql({
    dialect: MySQL,
    schema: Object.fromEntries(SANDBOX_TABLES.map((t) => [t.name, t.columns.map((c) => c.name)])),
  }),
];

export const SqlEditor: React.FC<SqlEditorProps> = ({
  questionId,
  accessCode,
  questionText,
  schemaReference,
  initialQuery = '',
  initialOutput = null,
  initialRunCount = 0,
  onQueryChange,
  onResult,
}) => {
  const [query, setQuery] = useState(initialQuery);
  const [result, setResult] = useState<QueryExecutionResult | null>(initialOutput);
  const [running, setRunning] = useState(false);
  const [runCount, setRunCount] = useState<number>(initialRunCount);
  const [rateLimitError, setRateLimitError] = useState<string | null>(null);
  const tables = tablesForQuestion(schemaReference);
  // On a phone a long table list would push the editor off the screen
  const [tablesOpen, setTablesOpen] = useState(() => window.innerWidth >= 768 || tables.length === 1);
  const outputSectionRef = useRef<HTMLDivElement>(null);

  const handleEditorChange = (value: string) => {
    setQuery(value);
    onQueryChange(value);
  };

  const handleRunQuery = async () => {
    if (!query.trim()) return;
    setRunning(true);
    setRateLimitError(null);

    try {
      const res = await fetch('/api/sandbox/run', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          accessCode,
          questionId,
          sql: query,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        if (res.status === 429 || data.attemptsExceeded) {
          setRateLimitError(data.error || 'Execution limit reached for this question.');
        } else {
          setResult({
            success: false,
            error: data.error || 'Execution failed',
          });
        }
      } else {
        setResult(data.result);
        const runs = data.queryAttempts || runCount + 1;
        setRunCount(runs);
        onResult(data.result, runs);
      }

      // Automatically ensure execution preview is scrolled into view cleanly
      setTimeout(() => {
        outputSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }, 120);
    } catch (err: any) {
      setResult({
        success: false,
        error: err instanceof TypeError ? 'Could not reach the server. Check your internet and run it again.' : err.message,
      });
    } finally {
      setRunning(false);
    }
  };

  return (
    <div className="space-y-5">
      <QuestionText text={questionText} />

      <details open={tablesOpen} onToggle={(e) => setTablesOpen(e.currentTarget.open)} className="overflow-hidden rounded-lg border border-gray-200 bg-white">
        <summary className="flex min-h-11 items-center justify-between gap-3 px-4 text-sm font-semibold text-gray-950 hover:bg-gray-50 active:bg-gray-100">
          Tables you can use
          <ChevronDown className={tablesOpen ? 'h-4 w-4 rotate-180 text-gray-500' : 'h-4 w-4 text-gray-500'} aria-hidden="true" />
        </summary>
        <div className="grid gap-x-8 gap-y-5 border-t border-gray-200 p-4 sm:grid-cols-2 xl:grid-cols-3">
          {tables.map((table) => (
            <div key={table.name} className="min-w-0">
              <p className="mb-1 font-mono text-sm font-semibold text-gray-950">{table.name}</p>
              <ul className="font-mono text-[13px] leading-6">
                {table.columns.map((c) => (
                  <li key={c.name} className="flex justify-between gap-3">
                    <span className="text-gray-900 break-all">{c.name}</span>
                    <span className="shrink-0 text-gray-500">{c.type}{c.isPk && ', key'}</span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </details>

      {rateLimitError && <ErrorNote>{rateLimitError}</ErrorNote>}

      <div className="overflow-hidden rounded-lg border border-gray-300 bg-white shadow-card focus-within:border-brand">
        <CodeMirror
          value={query}
          minHeight="170px"
          maxHeight="380px"
          theme="light"
          extensions={editorExtensions}
          onChange={handleEditorChange}
          placeholder="Write your MySQL query here"
          aria-label="Your SQL query"
          basicSetup={{ lineNumbers: true, foldGutter: false, highlightActiveLine: false, autocompletion: true }}
        />
        <div className="flex items-center justify-between gap-3 border-t border-gray-200 bg-gray-50 px-3 py-2">
          <span className="text-sm text-gray-600">{runCount > 0 ? `Run ${runCount} of 20` : ''}</span>
          <Button size="sm" onClick={handleRunQuery} isLoading={running} disabled={!query.trim()} icon={<Play className="h-4 w-4" aria-hidden="true" />}>Run query</Button>
        </div>
      </div>

      <div ref={outputSectionRef} className="scroll-mt-4" aria-live="polite">
        <h2 className="mb-2 text-sm font-semibold text-gray-950">Result</h2>
        <SqlResultTable result={result} isLoading={running} />
      </div>
    </div>
  );
};

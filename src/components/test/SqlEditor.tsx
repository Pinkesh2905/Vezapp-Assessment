'use client';

import React, { useState, useRef } from 'react';
import CodeMirror from '@uiw/react-codemirror';
import { sql } from '@codemirror/lang-sql';
import { Button } from '@/components/ui/Button';
import { SqlResultTable } from './SqlResultTable';
import { Play, Database, Table, ChevronDown, ChevronUp, Info, KeyRound } from 'lucide-react';
import type { QueryExecutionResult } from '@/types/sandbox';

interface SqlEditorProps {
  questionId: string;
  accessCode: string;
  questionText: string;
  schemaReference?: string | null;
  initialQuery?: string;
  initialOutput?: QueryExecutionResult | null;
  onQueryChange: (query: string, output?: QueryExecutionResult) => void;
}

const SAMPLE_DATABASE_TABLES = [
  {
    name: 'employees',
    description: 'Company employee records',
    columns: [
      { name: 'emp_id', type: 'INTEGER', isPk: true, note: 'Primary Key' },
      { name: 'emp_name', type: 'TEXT', note: 'Full Name' },
      { name: 'department', type: 'TEXT', note: 'e.g. Engineering, Sales, Marketing' },
      { name: 'salary', type: 'REAL', note: 'Monthly/Annual Salary amount' },
      { name: 'join_date', type: 'TEXT', note: 'YYYY-MM-DD format' },
    ],
  },
  {
    name: 'orders',
    description: 'Customer order transactions',
    columns: [
      { name: 'order_id', type: 'INTEGER', isPk: true, note: 'Primary Key' },
      { name: 'customer_id', type: 'INTEGER', note: 'Foreign Key -> customers.customer_id' },
      { name: 'product', type: 'TEXT', note: 'Product name' },
      { name: 'amount', type: 'REAL', note: 'Total order value ($)' },
      { name: 'order_date', type: 'TEXT', note: 'YYYY-MM-DD format' },
    ],
  },
  {
    name: 'customers',
    description: 'Registered customer profiles',
    columns: [
      { name: 'customer_id', type: 'INTEGER', isPk: true, note: 'Primary Key' },
      { name: 'customer_name', type: 'TEXT', note: 'Client/Business Name' },
      { name: 'city', type: 'TEXT', note: 'City of residence' },
    ],
  },
];

export const SqlEditor: React.FC<SqlEditorProps> = ({
  questionId,
  accessCode,
  questionText,
  schemaReference,
  initialQuery = '',
  initialOutput = null,
  onQueryChange,
}) => {
  const [query, setQuery] = useState(initialQuery);
  const [result, setResult] = useState<QueryExecutionResult | null>(initialOutput);
  const [running, setRunning] = useState(false);
  const [runCount, setRunCount] = useState<number>(0);
  const [rateLimitError, setRateLimitError] = useState<string | null>(null);
  const [showSchema, setShowSchema] = useState(true);
  const outputSectionRef = useRef<HTMLDivElement>(null);

  const handleEditorChange = (value: string) => {
    setQuery(value);
    onQueryChange(value, result || undefined);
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
        if (data.queryAttempts) setRunCount(data.queryAttempts);
        onQueryChange(query, data.result);
      }

      // Automatically ensure execution preview is scrolled into view cleanly
      setTimeout(() => {
        outputSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }, 120);
    } catch (err: any) {
      setResult({
        success: false,
        error: err.message || 'Network error running query',
      });
    } finally {
      setRunning(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Problem Description */}
      <div>
        <h2 className="text-base sm:text-lg font-bold text-gray-950 leading-relaxed select-none">
          {questionText}
        </h2>
      </div>

      {/* Schema Reference Panel (Always visible / toggleable) */}
      <div className="bg-white border border-gray-100 rounded-2xl overflow-hidden shadow-2xs text-xs">
        <div
          onClick={() => setShowSchema(!showSchema)}
          className="px-4 py-3 bg-[#F8FBFC] border-b border-gray-100 flex items-center justify-between cursor-pointer select-none hover:bg-gray-100/60 transition-colors"
        >
          <span className="font-bold text-gray-800 flex items-center gap-2">
            <Database className="w-4 h-4 text-[#089C9A]" />
            Database Schema &amp; Available Tables (Click to {showSchema ? 'collapse' : 'expand'})
          </span>
          <div className="flex items-center gap-1 text-gray-400 text-xs font-medium">
            <span>{showSchema ? 'Hide Schema' : 'Show Schema'}</span>
            {showSchema ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          </div>
        </div>

        {showSchema && (
          <div className="p-4 bg-white space-y-3">
            {schemaReference && (
              <div className="p-3 bg-[#EDFAF8] border border-teal-100 rounded-xl text-teal-950 font-mono text-xs">
                <strong>Question Schema Focus:</strong>
                <p className="mt-0.5 whitespace-pre-wrap">{schemaReference}</p>
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {SAMPLE_DATABASE_TABLES.map((table) => (
                <div
                  key={table.name}
                  className="p-3 bg-[#F8FBFC] border border-gray-100 rounded-xl space-y-1.5"
                >
                  <div className="flex items-center gap-1.5 font-mono font-bold text-xs text-gray-900 border-b border-gray-200/60 pb-1.5">
                    <Table className="w-3.5 h-3.5 text-[#089C9A]" />
                    <span>{table.name}</span>
                  </div>
                  <ul className="space-y-1 font-mono text-[11px] text-gray-700">
                    {table.columns.map((col) => (
                      <li key={col.name} className="flex items-center justify-between gap-1">
                        <span className="flex items-center gap-1">
                          {col.isPk && <KeyRound className="w-2.5 h-2.5 text-amber-600 shrink-0" />}
                          <strong className="text-gray-900">{col.name}</strong>
                        </span>
                        <span className="text-gray-400 text-[10px] uppercase font-sans">
                          {col.type}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Rate Limit Warning Banner */}
      {rateLimitError && (
        <div className="p-3.5 bg-amber-50 border border-amber-200 text-amber-800 text-xs rounded-2xl flex items-start gap-2.5 font-medium">
          <Info className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
          <span>{rateLimitError}</span>
        </div>
      )}

      {/* Code Editor Container */}
      <div className="border border-gray-200 rounded-2xl overflow-hidden shadow-xs">
        {/* Editor Toolbar */}
        <div className="bg-[#081B3A] px-4 py-2.5 flex items-center justify-between border-b border-gray-800">
          <div className="flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-full bg-red-400/80" />
            <span className="h-2.5 w-2.5 rounded-full bg-yellow-400/80" />
            <span className="h-2.5 w-2.5 rounded-full bg-green-400/80" />
            <span className="ml-2 text-xs font-mono text-gray-300">SQL Query Editor (MySQL Sandbox)</span>
          </div>

          <div className="flex items-center gap-3">
            {runCount > 0 && (
              <span className="text-[11px] font-mono text-gray-400">
                Runs used: <strong className="text-[#18E6D2]">{runCount}</strong>/20
              </span>
            )}
            <Button
              type="button"
              size="sm"
              variant="primary"
              onClick={handleRunQuery}
              isLoading={running}
              icon={<Play className="w-3.5 h-3.5 fill-current" />}
            >
              Run Query
            </Button>
          </div>
        </div>

        {/* CodeMirror 6 Instance */}
        <div className="bg-[#09182C] text-xs font-mono">
          <CodeMirror
            value={query}
            height="180px"
            theme="dark"
            extensions={[sql()]}
            onChange={handleEditorChange}
            placeholder="-- Write your SQL query here (e.g. SELECT, INSERT, UPDATE, CREATE TABLE)..."
            basicSetup={{
              lineNumbers: true,
              highlightActiveLineGutter: true,
              foldGutter: true,
              autocompletion: true,
            }}
          />
        </div>
      </div>

      {/* Result Output Preview */}
      <div ref={outputSectionRef} className="space-y-2 pt-1 scroll-mt-24">
        <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider">
          Query Execution Output Preview
        </label>
        <SqlResultTable result={result} isLoading={running} />
      </div>
    </div>
  );
};

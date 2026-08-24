'use client';

import React from 'react';
import type { QueryExecutionResult } from '@/types/sandbox';
import { CheckCircle2, AlertCircle, Clock } from 'lucide-react';

interface SqlResultTableProps {
  result: QueryExecutionResult | null;
  isLoading?: boolean;
}

export const SqlResultTable: React.FC<SqlResultTableProps> = ({ result, isLoading }) => {
  if (isLoading) {
    return (
      <div className="p-6 bg-gray-900 border border-gray-800 rounded-md text-center text-xs text-teal-300 font-mono flex items-center justify-center gap-2">
        <svg className="animate-spin h-4 w-4 text-[#18E6D2]" fill="none" viewBox="0 0 24 24">
          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
        </svg>
        Executing query in sandbox...
      </div>
    );
  }

  if (!result) {
    return (
      <div className="p-4 bg-gray-50 border border-gray-200 rounded-md text-xs text-gray-500 text-center font-mono">
        Click &quot;Run Query&quot; to execute your SQL against the sample database and preview the result set.
      </div>
    );
  }

  if (!result.success) {
    return (
      <div className="p-4 bg-red-950/80 border border-red-800/80 rounded-md text-red-300 text-xs font-mono">
        <div className="flex items-center gap-2 font-bold text-red-200 mb-1">
          <AlertCircle className="w-4 h-4 text-red-400" />
          Query Error
        </div>
        <p className="whitespace-pre-wrap">{result.error}</p>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      {/* Execution status banner */}
      <div className="flex items-center justify-between text-[11px] font-mono bg-gray-900 px-3 py-2 rounded-t-md text-gray-300 border border-gray-800">
        <span className="flex items-center gap-1.5 text-emerald-400 font-semibold">
          <CheckCircle2 className="w-3.5 h-3.5" />
          {result.message || 'Query executed successfully'}
        </span>
        {result.executionTimeMs !== undefined && (
          <span className="text-gray-400 flex items-center gap-1">
            <Clock className="w-3 h-3" /> {result.executionTimeMs}ms
          </span>
        )}
      </div>

      {/* Result Grid for SELECT queries */}
      {result.columns && result.columns.length > 0 && (
        <div className="overflow-x-auto border border-gray-800 rounded-b-md bg-gray-950 max-h-60">
          <table className="w-full text-left border-collapse text-xs font-mono">
            <thead>
              <tr className="bg-gray-900/90 border-b border-gray-800 text-[#18E6D2]">
                <th className="px-3 py-2 text-gray-500 w-8 text-center text-[10px]">#</th>
                {result.columns.map((col, idx) => (
                  <th key={idx} className="px-3 py-2 font-semibold whitespace-nowrap">
                    {col}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-800/60 text-gray-200">
              {result.rows && result.rows.length > 0 ? (
                result.rows.map((row, rIdx) => (
                  <tr key={rIdx} className="hover:bg-gray-900/50">
                    <td className="px-3 py-1.5 text-center text-gray-600 text-[10px]">{rIdx + 1}</td>
                    {row.map((cell, cIdx) => (
                      <td key={cIdx} className="px-3 py-1.5 whitespace-nowrap">
                        {cell === null ? <span className="text-gray-500 italic">NULL</span> : String(cell)}
                      </td>
                    ))}
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={result.columns.length + 1} className="px-4 py-4 text-center text-gray-500 italic">
                    (0 rows returned)
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* Table Schema Grid for DDL statements (CREATE / ALTER TABLE) */}
      {result.tableSchema && result.tableSchema.length > 0 && (
        <div className="overflow-x-auto border border-gray-800 rounded-b-md bg-gray-950 p-2">
          <p className="text-[11px] font-mono text-gray-400 mb-1 font-semibold">Resulting Table Schema:</p>
          <table className="w-full text-xs font-mono text-gray-200">
            <thead>
              <tr className="border-b border-gray-800 text-teal-400">
                <th className="p-1">Column</th>
                <th className="p-1">Type</th>
                <th className="p-1">Not Null</th>
                <th className="p-1">PK</th>
              </tr>
            </thead>
            <tbody>
              {result.tableSchema.map((col, idx) => (
                <tr key={idx} className="border-b border-gray-800/40">
                  <td className="p-1 text-white font-bold">{col.name}</td>
                  <td className="p-1 text-gray-400">{col.type || 'TEXT'}</td>
                  <td className="p-1">{col.notnull ? 'YES' : 'NO'}</td>
                  <td className="p-1">{col.pk ? 'YES' : 'NO'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

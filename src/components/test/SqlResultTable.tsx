import React from 'react';
import type { QueryExecutionResult } from '@/types/sandbox';
import { DataTable } from '@/components/ui/DataTable';
import { Spinner } from '@/components/ui/States';

export const SqlResultTable: React.FC<{ result: QueryExecutionResult | null; isLoading?: boolean }> = ({ result, isLoading }) => {
  if (isLoading) {
    return <p className="flex items-center gap-2 text-sm text-gray-600"><Spinner /> Running your query</p>;
  }
  if (!result) {
    return <p className="text-sm text-gray-500">Run your query to see its result here. You can run it as often as you need, up to 20 times.</p>;
  }
  if (!result.success) {
    return (
      <div className="rounded-md border border-wrong/30 bg-wrong-tint px-3 py-2.5 text-sm">
        <p className="font-semibold text-wrong">The query did not run</p>
        <p className="mt-1 font-mono text-[13px] text-gray-900 whitespace-pre-wrap break-words">{result.error}</p>
      </div>
    );
  }
  return (
    <div className="space-y-3">
      {result.columns && result.columns.length > 0 ? (
        <DataTable columns={result.columns} rows={result.rows ?? []} />
      ) : (
        <p className="text-sm font-medium text-brand">{result.message || 'The query ran.'}</p>
      )}
      {result.tableSchema && result.tableSchema.length > 0 && (
        <DataTable
          columns={['Column', 'Type', 'Not null', 'Primary key']}
          rows={result.tableSchema.map((c) => [c.name, c.type || 'TEXT', c.notnull ? 'Yes' : 'No', c.pk ? 'Yes' : 'No'])}
        />
      )}
    </div>
  );
};

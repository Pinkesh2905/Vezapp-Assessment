import React from 'react';

/** Plain table for query results and expected results. Scrolls inside itself. */
export const DataTable: React.FC<{ columns: string[]; rows: unknown[][]; maxRows?: number }> = ({ columns, rows, maxRows = 200 }) => (
  <div>
    <div tabIndex={0} role="region" aria-label="Result table" className="max-h-72 w-full overflow-auto rounded-md border border-gray-200 bg-white">
      <table className="border-collapse text-left text-[13px]">
        <thead className="sticky top-0 bg-gray-100 text-gray-700">
          <tr>
            {columns.map((c, i) => (
              <th key={i} className="px-3 py-2 font-semibold whitespace-nowrap">{c}</th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-100 text-gray-900">
          {rows.slice(0, maxRows).map((row, r) => (
            <tr key={r}>
              {row.map((cell, c) => (
                <td key={c} className="px-3 py-1.5 whitespace-nowrap">
                  {cell === null || cell === undefined ? <span className="text-gray-400">NULL</span> : String(cell)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
    <p className="mt-1.5 text-xs text-gray-500">
      {rows.length} {rows.length === 1 ? 'row' : 'rows'}
      {rows.length > maxRows && `, first ${maxRows} shown`}
    </p>
  </div>
);

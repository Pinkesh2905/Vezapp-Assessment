'use client';

import React from 'react';
import { Table as TableIcon } from 'lucide-react';

interface ExcelGridProps {
  data: {
    headers: string[];
    rows: any[][];
  } | null;
}

export const ExcelGrid: React.FC<ExcelGridProps> = ({ data }) => {
  if (!data || !data.headers || data.headers.length === 0) {
    return null;
  }

  return (
    <div className="space-y-2">
      <div className="flex items-center gap-1.5 text-xs font-semibold text-gray-700">
        <TableIcon className="w-3.5 h-3.5 text-[#0F9688]" />
        <span>Context Sample Data Grid (Spreadsheet Preview)</span>
      </div>

      <div className="overflow-x-auto border border-gray-300 rounded-md bg-white shadow-xs">
        <table className="w-full text-left border-collapse text-xs font-mono select-none">
          <thead>
            {/* Header row with Excel column labels */}
            <tr className="bg-gray-100 border-b border-gray-300 text-gray-700">
              <th className="px-2.5 py-1.5 bg-gray-200 border-r border-gray-300 text-center w-8 text-[11px] font-bold text-gray-600">
                #
              </th>
              {data.headers.map((header, idx) => (
                <th
                  key={idx}
                  className="px-3 py-1.5 border-r border-gray-300 font-bold text-gray-800 whitespace-nowrap"
                >
                  {header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200">
            {data.rows.map((row, rIdx) => (
              <tr key={rIdx} className="hover:bg-gray-50/80">
                {/* Excel row numbers starting from 2 (since row 1 is header) */}
                <td className="px-2.5 py-1.5 bg-gray-100/80 border-r border-gray-300 text-center text-gray-500 font-semibold text-[11px]">
                  {rIdx + 2}
                </td>
                {row.map((cell, cIdx) => (
                  <td
                    key={cIdx}
                    className="px-3 py-1.5 border-r border-gray-200 text-gray-900 whitespace-nowrap bg-white"
                  >
                    {cell !== null && cell !== undefined ? String(cell) : ''}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

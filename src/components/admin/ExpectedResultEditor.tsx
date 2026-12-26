'use client';

import React, { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Plus, Trash2 } from 'lucide-react';

interface ExpectedResultEditorProps {
  value?: string;
  onChange: (jsonString: string) => void;
}

export const ExpectedResultEditor: React.FC<ExpectedResultEditorProps> = ({
  value,
  onChange,
}) => {
  const parseInitial = () => {
    if (!value) return { columns: ['col1'], rows: [['value1']] };
    try {
      const parsed = JSON.parse(value);
      if (parsed.columns && Array.isArray(parsed.rows)) return parsed;
      return { columns: ['col1'], rows: [['value1']] };
    } catch {
      return { columns: ['col1'], rows: [['value1']] };
    }
  };

  const [data, setData] = useState<{ columns: string[]; rows: any[][] }>(parseInitial);

  const updateParent = (newData: { columns: string[]; rows: any[][] }) => {
    setData(newData);
    onChange(JSON.stringify(newData));
  };

  const addColumn = () => {
    const colName = `col${data.columns.length + 1}`;
    const newColumns = [...data.columns, colName];
    const newRows = data.rows.map((r) => [...r, '']);
    updateParent({ columns: newColumns, rows: newRows });
  };

  const removeColumn = (index: number) => {
    if (data.columns.length <= 1) return;
    const newColumns = data.columns.filter((_, i) => i !== index);
    const newRows = data.rows.map((r) => r.filter((_, i) => i !== index));
    updateParent({ columns: newColumns, rows: newRows });
  };

  const updateColumnName = (index: number, name: string) => {
    const newColumns = [...data.columns];
    newColumns[index] = name;
    updateParent({ columns: newColumns, rows: data.rows });
  };

  const addRow = () => {
    const emptyRow = new Array(data.columns.length).fill('');
    updateParent({ columns: data.columns, rows: [...data.rows, emptyRow] });
  };

  const removeRow = (index: number) => {
    if (data.rows.length <= 1) return;
    const newRows = data.rows.filter((_, i) => i !== index);
    updateParent({ columns: data.columns, rows: newRows });
  };

  const updateCellValue = (rowIndex: number, colIndex: number, val: string) => {
    const newRows = data.rows.map((row, rIdx) => {
      if (rIdx !== rowIndex) return row;
      const copy = [...row];
      // Convert numeric string to number if possible
      const num = Number(val);
      copy[colIndex] = val !== '' && !isNaN(num) ? num : val;
      return copy;
    });
    updateParent({ columns: data.columns, rows: newRows });
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div><p className="text-sm font-medium text-gray-800">Expected result</p><p className="text-sm text-gray-500">The candidate gets the mark when their query returns these rows.</p></div>
        <div className="flex gap-2">
          <Button type="button" variant="outline" size="sm" onClick={addColumn} icon={<Plus className="w-3.5 h-3.5" />}>
            Add column
          </Button>
          <Button type="button" variant="outline" size="sm" onClick={addRow} icon={<Plus className="w-3.5 h-3.5" />}>
            Add row
          </Button>
        </div>
      </div>

      <div className="overflow-x-auto border border-gray-200 rounded-md bg-white">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-gray-100 border-b border-gray-200">
              <th className="p-2 text-gray-400 w-8 text-center">#</th>
              {data.columns.map((col, cIdx) => (
                <th key={cIdx} className="p-2 min-w-[150px]">
                  <div className="flex items-center gap-1">
                    <Input
                      value={col}
                      onChange={(e) => updateColumnName(cIdx, e.target.value)}
                      className="font-mono"
                    />
                    {data.columns.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removeColumn(cIdx)}
                        aria-label="Remove"
                        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-md text-gray-500 hover:bg-wrong-tint hover:text-wrong active:bg-gray-200"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </th>
              ))}
              <th className="p-2 w-10"></th>
            </tr>
          </thead>
          <tbody>
            {data.rows.map((row, rIdx) => (
              <tr key={rIdx} className="border-b border-gray-100">
                <td className="p-2 text-center text-gray-400 ">{rIdx + 1}</td>
                {row.map((cell, cIdx) => (
                  <td key={cIdx} className="p-2">
                    <Input
                      value={cell ?? ''}
                      onChange={(e) => updateCellValue(rIdx, cIdx, e.target.value)}
                      className="font-mono"
                    />
                  </td>
                ))}
                <td className="p-2 text-center">
                  {data.rows.length > 1 && (
                    <button
                      type="button"
                      onClick={() => removeRow(rIdx)}
                      aria-label="Remove"
                        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-md text-gray-500 hover:bg-wrong-tint hover:text-wrong active:bg-gray-200"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

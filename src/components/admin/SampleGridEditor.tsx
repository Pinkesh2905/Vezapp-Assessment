'use client';

import React, { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Plus, Trash2 } from 'lucide-react';

interface SampleGridEditorProps {
  value?: string;
  onChange: (jsonString: string) => void;
}

export const SampleGridEditor: React.FC<SampleGridEditorProps> = ({
  value,
  onChange,
}) => {
  const parseInitial = () => {
    if (!value) return { headers: ['A (Region)', 'B (Sales)'], rows: [['North', 1500], ['South', 2300]] };
    try {
      const parsed = JSON.parse(value);
      if (parsed.headers && Array.isArray(parsed.rows)) return parsed;
      return { headers: ['A (Region)', 'B (Sales)'], rows: [['North', 1500], ['South', 2300]] };
    } catch {
      return { headers: ['A (Region)', 'B (Sales)'], rows: [['North', 1500], ['South', 2300]] };
    }
  };

  const [data, setData] = useState<{ headers: string[]; rows: any[][] }>(parseInitial);

  const updateParent = (newData: { headers: string[]; rows: any[][] }) => {
    setData(newData);
    onChange(JSON.stringify(newData));
  };

  const addHeader = () => {
    const letter = String.fromCharCode(65 + data.headers.length);
    const newHeaders = [...data.headers, `${letter} (Col)`];
    const newRows = data.rows.map((r) => [...r, '']);
    updateParent({ headers: newHeaders, rows: newRows });
  };

  const removeHeader = (index: number) => {
    if (data.headers.length <= 1) return;
    const newHeaders = data.headers.filter((_, i) => i !== index);
    const newRows = data.rows.map((r) => r.filter((_, i) => i !== index));
    updateParent({ headers: newHeaders, rows: newRows });
  };

  const updateHeaderName = (index: number, name: string) => {
    const newHeaders = [...data.headers];
    newHeaders[index] = name;
    updateParent({ headers: newHeaders, rows: data.rows });
  };

  const addRow = () => {
    const emptyRow = new Array(data.headers.length).fill('');
    updateParent({ headers: data.headers, rows: [...data.rows, emptyRow] });
  };

  const removeRow = (index: number) => {
    if (data.rows.length <= 1) return;
    const newRows = data.rows.filter((_, i) => i !== index);
    updateParent({ headers: data.headers, rows: newRows });
  };

  const updateCellValue = (rowIndex: number, colIndex: number, val: string) => {
    const newRows = data.rows.map((row, rIdx) => {
      if (rIdx !== rowIndex) return row;
      const copy = [...row];
      const num = Number(val);
      copy[colIndex] = val !== '' && !isNaN(num) ? num : val;
      return copy;
    });
    updateParent({ headers: data.headers, rows: newRows });
  };

  return (
    <div className="space-y-3 bg-gray-50 p-4 rounded-md border border-gray-200">
      <div className="flex items-center justify-between">
        <label className="text-xs font-semibold text-gray-700">Sample Spreadsheet Data Grid</label>
        <div className="flex gap-2">
          <Button type="button" variant="outline" size="sm" onClick={addHeader} icon={<Plus className="w-3.5 h-3.5" />}>
            Add Column
          </Button>
          <Button type="button" variant="outline" size="sm" onClick={addRow} icon={<Plus className="w-3.5 h-3.5" />}>
            Add Row
          </Button>
        </div>
      </div>

      <div className="overflow-x-auto border border-gray-200 rounded-md bg-white">
        <table className="w-full text-xs">
          <thead>
            <tr className="bg-gray-100 border-b border-gray-200">
              <th className="p-2 text-gray-400 w-8 text-center">#</th>
              {data.headers.map((h, cIdx) => (
                <th key={cIdx} className="p-2 min-w-[120px]">
                  <div className="flex items-center gap-1">
                    <Input
                      value={h}
                      onChange={(e) => updateHeaderName(cIdx, e.target.value)}
                      className="text-xs font-mono py-1 px-1.5 h-7"
                    />
                    {data.headers.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removeHeader(cIdx)}
                        className="text-gray-400 hover:text-red-500 p-0.5"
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
                <td className="p-2 text-center text-gray-400 font-mono text-[10px]">{rIdx + 1}</td>
                {row.map((cell, cIdx) => (
                  <td key={cIdx} className="p-2">
                    <Input
                      value={cell ?? ''}
                      onChange={(e) => updateCellValue(rIdx, cIdx, e.target.value)}
                      className="text-xs font-mono py-1 px-1.5 h-7"
                    />
                  </td>
                ))}
                <td className="p-2 text-center">
                  {data.rows.length > 1 && (
                    <button
                      type="button"
                      onClick={() => removeRow(rIdx)}
                      className="text-gray-400 hover:text-red-500 p-0.5"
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

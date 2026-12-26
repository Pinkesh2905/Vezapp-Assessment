import React from 'react';

interface ExcelGridProps {
  data: { headers: string[]; rows: any[][] } | null;
}

/** The sample sheet, with the same column letters and row numbers as Excel. Row 1 holds the headings. */
export const ExcelGrid: React.FC<ExcelGridProps> = ({ data }) => {
  if (!data?.headers?.length) return null;
  const letter = (h: string, i: number) => h.match(/^([A-Z]) \(/)?.[1] ?? String.fromCharCode(65 + i);
  const name = (h: string) => h.match(/^[A-Z] \((.*)\)$/)?.[1] ?? h;
  const side = 'sticky left-0 border-r border-gray-300 bg-gray-100 px-2.5 text-center font-medium text-gray-600';

  return (
    <div>
      <p className="mb-1.5 text-sm font-semibold text-gray-950">Sample sheet</p>
      <div tabIndex={0} role="region" aria-label="Sample sheet" className="w-fit max-w-full overflow-x-auto rounded-md border border-gray-300 bg-white">
        <table className="border-collapse text-left text-[13px] text-gray-900">
          <thead>
            <tr className="border-b border-gray-300 bg-gray-100 text-center text-gray-600">
              <th className={side} aria-label="Row" />
              {data.headers.map((h, i) => <th key={i} className="border-r border-gray-300 px-3 py-1 font-medium last:border-r-0">{letter(h, i)}</th>)}
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200">
            <tr>
              <td className={side}>1</td>
              {data.headers.map((h, i) => <td key={i} className="border-r border-gray-200 px-3 py-1.5 font-semibold whitespace-nowrap last:border-r-0">{name(h)}</td>)}
            </tr>
            {data.rows.map((row, r) => (
              <tr key={r}>
                <td className={side}>{r + 2}</td>
                {row.map((cell, c) => <td key={c} className="border-r border-gray-200 px-3 py-1.5 whitespace-pre last:border-r-0">{cell ?? ''}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

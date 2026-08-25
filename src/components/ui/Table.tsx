import React from 'react';
import { clsx } from 'clsx';

interface TableProps {
  headers: string[];
  children: React.ReactNode;
  emptyText?: string;
  className?: string;
}

export const Table: React.FC<TableProps> = ({
  headers,
  children,
  emptyText = 'No records found',
  className,
}) => {
  const hasRows = React.Children.count(children) > 0;

  return (
    <div className={clsx('w-full overflow-x-auto border border-gray-100/90 rounded-3xl bg-white shadow-[0_4px_20px_rgba(0,0,0,0.02)]', className)}>
      <table className="w-full text-left border-collapse text-sm">
        <thead>
          <tr className="bg-[#F8FBFC] border-b border-gray-100">
            {headers.map((h, i) => (
              <th key={i} className="px-5 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-50">
          {hasRows ? (
            children
          ) : (
            <tr>
              <td colSpan={headers.length} className="px-5 py-12 text-center text-xs sm:text-sm text-gray-400 font-medium">
                {emptyText}
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
};

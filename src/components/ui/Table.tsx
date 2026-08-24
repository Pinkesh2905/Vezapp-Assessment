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
    <div className={clsx('w-full overflow-x-auto border border-gray-200 rounded-lg bg-white', className)}>
      <table className="w-full text-left border-collapse text-sm">
        <thead>
          <tr className="bg-gray-50/80 border-b border-gray-200">
            {headers.map((h, i) => (
              <th key={i} className="px-4 py-3 text-xs font-semibold text-gray-600 uppercase tracking-wider">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-100">
          {hasRows ? (
            children
          ) : (
            <tr>
              <td colSpan={headers.length} className="px-4 py-8 text-center text-sm text-gray-500">
                {emptyText}
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
};

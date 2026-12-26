import React from 'react';
import { clsx } from 'clsx';

export const Spinner: React.FC<{ className?: string }> = ({ className = 'h-4 w-4' }) => (
  <span className={clsx('inline-block shrink-0 animate-spin rounded-full border-2 border-current border-t-transparent', className)} aria-hidden="true" />
);

/** Grey rows in the shape of the list that is loading */
export const Loading: React.FC<{ label: string; rows?: number }> = ({ label, rows = 4 }) => (
  <div className="panel divide-y divide-gray-100" role="status">
    <span className="sr-only">{label}</span>
    {Array.from({ length: rows }, (_, i) => (
      <div key={i} className="flex items-center gap-4 p-4" aria-hidden="true">
        <span className="h-4 w-1/3 rounded-sm bg-gray-100" />
        <span className="h-4 flex-1 rounded-sm bg-gray-50" />
      </div>
    ))}
  </div>
);

export const Empty: React.FC<{ title: string; children?: React.ReactNode; action?: React.ReactNode }> = ({ title, children, action }) => (
  <div className="panel px-5 py-10 text-center">
    <p className="font-semibold text-gray-900">{title}</p>
    {children && <p className="mx-auto mt-1 max-w-md text-sm text-gray-500">{children}</p>}
    {action && <div className="mt-5">{action}</div>}
  </div>
);

export const ErrorNote: React.FC<{ children: React.ReactNode; className?: string }> = ({ children, className }) => (
  <p role="alert" className={clsx('rounded-md border border-wrong/30 bg-wrong-tint px-3 py-2.5 text-sm font-medium text-wrong', className)}>
    {children}
  </p>
);

export const PageHeader: React.FC<{ title: string; note?: React.ReactNode; action?: React.ReactNode }> = ({ title, note, action }) => (
  <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
    <div className="min-w-0">
      <h1 className="text-[26px] font-extrabold leading-tight text-gray-950 sm:text-[32px]">{title}</h1>
      {note && <p className="mt-1 max-w-2xl text-sm text-gray-500">{note}</p>}
    </div>
    {action && <div className="flex shrink-0 flex-wrap gap-2">{action}</div>}
  </div>
);

/** Row of choices where one is on. Scrolls sideways inside itself on small screens. */
export function Segments<T extends string>({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: T;
  onChange: (v: T) => void;
  options: { value: T; label: string; count?: number }[];
}) {
  return (
    <div role="group" aria-label={label} className="flex max-w-full gap-1 overflow-x-auto p-0.5">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          aria-pressed={value === o.value}
          onClick={() => onChange(o.value)}
          className={clsx(
            'min-h-11 shrink-0 rounded-md px-3 text-sm font-medium whitespace-nowrap transition-colors duration-100 lg:min-h-9',
            value === o.value ? 'bg-brand-tint text-brand-dark' : 'text-gray-600 hover:bg-gray-100 active:bg-gray-200'
          )}
        >
          {o.label}
          {o.count !== undefined && <span className={clsx('ml-1.5', value === o.value ? 'text-brand-dark' : 'text-gray-400')}>{o.count}</span>}
        </button>
      ))}
    </div>
  );
}

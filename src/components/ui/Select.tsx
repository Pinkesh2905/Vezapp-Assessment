import React, { useId } from 'react';
import { clsx } from 'clsx';
import { ChevronDown } from 'lucide-react';
import { Field } from './Input';

export interface SelectOption {
  label: string;
  value: string;
}

interface SelectProps {
  label?: string;
  options: SelectOption[];
  value?: string;
  onChange?: (e: { target: { value: string } }) => void;
  placeholder?: string;
  error?: string;
  helperText?: string;
  className?: string;
  id?: string;
  disabled?: boolean;
  'aria-label'?: string;
}

/** The device's own list: a wheel on iPhone, a sheet on Android, a menu on a laptop. It is never cut off by a window. */
export const Select: React.FC<SelectProps> = ({ label, options = [], value = '', onChange, placeholder, error, helperText, className, id, disabled, ...rest }) => {
  const auto = useId();
  const selectId = id || auto;
  return (
    <Field id={selectId} label={label} error={error} helperText={helperText}>
      <span className="relative block">
        <select
          id={selectId}
          value={value}
          onChange={(e) => onChange?.(e)}
          disabled={disabled}
          aria-invalid={Boolean(error)}
          aria-label={rest['aria-label']}
          className={clsx('field appearance-none truncate !pr-9 disabled:cursor-not-allowed disabled:bg-gray-100 disabled:text-gray-400', className)}
        >
          {placeholder && (
            <option value="" disabled>
              {placeholder}
            </option>
          )}
          {options.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
        <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-500" aria-hidden="true" />
      </span>
    </Field>
  );
};

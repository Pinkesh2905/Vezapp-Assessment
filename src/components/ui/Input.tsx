import React, { useId } from 'react';
import { clsx } from 'clsx';

interface FieldInfo {
  label?: string;
  error?: string;
  helperText?: string;
}

/** Label above, help or error below. Shared by Input, Textarea and Select. */
export const Field: React.FC<FieldInfo & { id: string; children: React.ReactNode }> = ({ id, label, error, helperText, children }) => (
  <div className="w-full">
    {label && (
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium text-gray-800">
        {label}
      </label>
    )}
    {children}
    {(error || helperText) && (
      <p id={`${id}-note`} className={clsx('mt-1.5 text-sm', error ? 'font-medium text-wrong' : 'text-gray-500')}>
        {error || helperText}
      </p>
    )}
  </div>
);

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement>, FieldInfo {}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(({ label, error, helperText, className, id, ...props }, ref) => {
  const auto = useId();
  const inputId = id || auto;
  return (
    <Field id={inputId} label={label} error={error} helperText={helperText}>
      <input
        id={inputId}
        ref={ref}
        className={clsx('field', className)}
        aria-invalid={Boolean(error)}
        aria-describedby={error || helperText ? `${inputId}-note` : undefined}
        {...props}
      />
    </Field>
  );
});
Input.displayName = 'Input';

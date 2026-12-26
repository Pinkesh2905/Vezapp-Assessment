import React, { useId } from 'react';
import { clsx } from 'clsx';
import { Field } from './Input';

interface TextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  error?: string;
  helperText?: string;
}

export const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(({ label, error, helperText, className, id, rows = 3, ...props }, ref) => {
  const auto = useId();
  const areaId = id || auto;
  return (
    <Field id={areaId} label={label} error={error} helperText={helperText}>
      <textarea id={areaId} ref={ref} rows={rows} className={clsx('field leading-relaxed', className)} aria-invalid={Boolean(error)} {...props} />
    </Field>
  );
});
Textarea.displayName = 'Textarea';

import React from 'react';
import { Input } from '@/components/ui/Input';

interface FormulaInputProps {
  value: string;
  onChange: (val: string) => void;
}

export const FormulaInput: React.FC<FormulaInputProps> = ({ value, onChange }) => (
  <div className="max-w-3xl">
    <Input
      label="Your formula"
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder="=SUM(B2:B10)"
      className="font-mono"
      spellCheck={false}
      autoCapitalize="none"
      autoCorrect="off"
      autoComplete="off"
      helperText="Start with = and use the cell addresses from the sample sheet. Any correct formula counts."
    />
  </div>
);

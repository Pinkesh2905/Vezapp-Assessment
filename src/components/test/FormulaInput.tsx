'use client';

import React from 'react';
import { FunctionSquare } from 'lucide-react';

interface FormulaInputProps {
  value: string;
  onChange: (val: string) => void;
  placeholder?: string;
}

export const FormulaInput: React.FC<FormulaInputProps> = ({
  value,
  onChange,
  placeholder = '=SUM(B2:B10)',
}) => {
  return (
    <div className="space-y-2">
      <label className="block text-xs font-semibold text-gray-700 flex items-center gap-1.5">
        <FunctionSquare className="w-4 h-4 text-[#0F9688]" />
        Your Excel Formula (Begin with <code className="font-mono text-gray-900 bg-gray-100 px-1 py-0.5 rounded">=</code>):
      </label>

      <div className="relative flex items-center">
        <span className="absolute left-3 font-mono font-bold text-gray-400 text-sm select-none">
          fx
        </span>
        <input
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className="w-full pl-9 pr-3 py-2.5 text-sm font-mono bg-white border border-gray-300 rounded-md transition-colors focus:outline-none focus:ring-2 focus:ring-[#18E6D2] focus:border-transparent text-gray-900 placeholder-gray-400"
          spellCheck={false}
          autoCapitalize="none"
          autoComplete="off"
        />
      </div>

      <p className="text-[11px] text-gray-500">
        Enter formula using standard Excel function syntax (e.g. <code className="font-mono text-gray-700">=VLOOKUP(...)</code>, <code className="font-mono text-gray-700">=SUMIF(...)</code>, <code className="font-mono text-gray-700">=IF(...)</code>).
      </p>
    </div>
  );
};

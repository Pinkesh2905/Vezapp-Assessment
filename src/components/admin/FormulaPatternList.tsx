'use client';

import React, { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Plus, Trash2 } from 'lucide-react';

interface FormulaPatternListProps {
  value?: string;
  onChange: (jsonString: string) => void;
}

export const FormulaPatternList: React.FC<FormulaPatternListProps> = ({
  value,
  onChange,
}) => {
  const parseInitial = () => {
    if (!value) return ['=SUM(B2:B10)', 'SUM(B2:B10)'];
    try {
      const parsed = JSON.parse(value);
      if (Array.isArray(parsed)) return parsed;
      return ['=SUM(B2:B10)', 'SUM(B2:B10)'];
    } catch {
      return ['=SUM(B2:B10)', 'SUM(B2:B10)'];
    }
  };

  const [patterns, setPatterns] = useState<string[]>(parseInitial);

  const updateParent = (newPatterns: string[]) => {
    setPatterns(newPatterns);
    onChange(JSON.stringify(newPatterns));
  };

  const addPattern = () => {
    updateParent([...patterns, '']);
  };

  const removePattern = (index: number) => {
    if (patterns.length <= 1) return;
    updateParent(patterns.filter((_, i) => i !== index));
  };

  const updatePattern = (index: number, val: string) => {
    const copy = [...patterns];
    copy[index] = val;
    updateParent(copy);
  };

  return (
    <div className="space-y-3 bg-gray-50 p-4 rounded-md border border-gray-200">
      <div className="flex items-center justify-between">
        <label className="text-xs font-semibold text-gray-700">Acceptable Formula Patterns</label>
        <Button type="button" variant="outline" size="sm" onClick={addPattern} icon={<Plus className="w-3.5 h-3.5" />}>
          Add Pattern
        </Button>
      </div>
      <div className="space-y-2">
        {patterns.map((pat, idx) => (
          <div key={idx} className="flex items-center gap-2">
            <Input
              value={pat}
              onChange={(e) => updatePattern(idx, e.target.value)}
              placeholder="e.g. =SUM(B2:B10) or VLOOKUP(A2, B2:D10, 2, FALSE)"
              className="font-mono text-xs"
            />
            {patterns.length > 1 && (
              <button
                type="button"
                onClick={() => removePattern(idx)}
                className="text-gray-400 hover:text-red-500 p-1"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            )}
          </div>
        ))}
      </div>
      <p className="text-[11px] text-gray-500">
        Include common variations (e.g. with and without leading `=` sign, uppercase/lowercase function names, alternate parameter spacing).
      </p>
    </div>
  );
};

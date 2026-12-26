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
    <div className="space-y-3">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div><p className="text-sm font-medium text-gray-800">Accepted formulas</p><p className="text-sm text-gray-500">Other formulas that give the same result on the sample sheet are accepted too.</p></div>
        <Button type="button" variant="outline" size="sm" onClick={addPattern} icon={<Plus className="w-3.5 h-3.5" />}>
          Add formula
        </Button>
      </div>
      <div className="space-y-2">
        {patterns.map((pat, idx) => (
          <div key={idx} className="flex items-center gap-2">
            <Input
              value={pat}
              onChange={(e) => updatePattern(idx, e.target.value)}
              placeholder="e.g. =SUM(B2:B10) or VLOOKUP(A2, B2:D10, 2, FALSE)"
              className="font-mono"
            />
            {patterns.length > 1 && (
              <button
                type="button"
                onClick={() => removePattern(idx)}
                aria-label="Remove"
                        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-md text-gray-500 hover:bg-wrong-tint hover:text-wrong active:bg-gray-200"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};

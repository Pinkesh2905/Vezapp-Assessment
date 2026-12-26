import React from 'react';
import { CATEGORIES } from '@/config/categories';

type Score = { total: number; passed: number };

/** Small coloured chip per section: "Excel: 4" for counts or "Excel: 3/4" for scores. Empty sections are hidden. */
export const SectionChips: React.FC<{ counts?: Record<string, number>; scores?: Record<string, Score> }> = ({ counts, scores }) => (
  <div className="flex flex-wrap gap-1 text-[10.5px] font-semibold">
    {CATEGORIES.map((c) => {
      const total = scores ? scores[c.id]?.total : counts?.[c.id];
      if (!total) return null;
      return (
        <span key={c.id} title={c.label} className={`px-2 py-0.5 rounded-full border whitespace-nowrap ${c.chipClass}`}>
          {c.short}: {scores ? `${scores[c.id].passed}/${total}` : total}
        </span>
      );
    })}
  </div>
);

import React from 'react';
import { CATEGORIES } from '@/config/categories';

/** Number of questions per section, in plain text: "MySQL Theory 5, Excel Formula 6" */
export const SectionCounts: React.FC<{ counts?: Record<string, number> }> = ({ counts }) => (
  <>
    {CATEGORIES.filter((c) => counts?.[c.id])
      .map((c) => `${c.label} ${counts![c.id]}`)
      .join(', ')}
  </>
);

import React from 'react';
import { clsx } from 'clsx';
import { getCategory } from '@/config/categories';

interface QuestionNavProps {
  questions: { id: string; category: string }[];
  current: number;
  isAnswered: (id: string) => boolean;
  onGo: (index: number) => void;
}

/** All question numbers, grouped by section. Filled = answered. */
export const QuestionNav: React.FC<QuestionNavProps> = ({ questions, current, isAnswered, onGo }) => (
  <div className="space-y-4">
    {[...new Set(questions.map((q) => q.category))].map((cat) => (
      <div key={cat}>
        <p className="mb-1.5 text-[13px] font-medium text-gray-600">{getCategory(cat).label}</p>
        <div className="flex flex-wrap gap-1.5">
          {questions.map((q, i) =>
            q.category !== cat ? null : (
              <button
                key={q.id}
                type="button"
                onClick={() => onGo(i)}
                aria-label={`Question ${i + 1}, ${isAnswered(q.id) ? 'answered' : 'not answered'}`}
                aria-current={i === current ? 'step' : undefined}
                className={clsx(
                  'h-11 w-11 rounded-md border text-sm font-semibold transition-colors duration-100 active:scale-95 lg:h-9 lg:w-9 lg:rounded-[10px]',
                  isAnswered(q.id) ? 'border-brand bg-brand text-white hover:bg-brand-dark' : 'border-gray-300 bg-white text-gray-800 hover:border-gray-500',
                  i === current && 'outline-2 outline-offset-2 outline-gray-950'
                )}
              >
                {i + 1}
              </button>
            )
          )}
        </div>
      </div>
    ))}
  </div>
);

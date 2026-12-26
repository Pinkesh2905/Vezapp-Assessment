import React from 'react';
import { clsx } from 'clsx';
import { InlineCode, QuestionText } from './QuestionText';

interface McqQuestionProps {
  questionText: string;
  options: string[];
  selectedAnswer?: string;
  onSelectAnswer: (val: string) => void;
}

export const McqQuestion: React.FC<McqQuestionProps> = ({ questionText, options, selectedAnswer, onSelectAnswer }) => (
  <div className="space-y-6">
    <QuestionText text={questionText} />
    <div role="radiogroup" aria-label="Choose one answer" className="max-w-3xl space-y-2.5">
      {options.map((opt, i) => {
        const chosen = selectedAnswer === opt;
        return (
          <label
            key={i}
            className={clsx(
              'flex min-h-14 items-start gap-3 rounded-lg border px-5 py-4 text-[15px] leading-6 transition-colors duration-100 has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-brand',
              chosen ? 'border-brand bg-brand-tint text-gray-950 ring-1 ring-inset ring-brand' : 'border-gray-200 bg-white text-gray-800 shadow-card hover:border-brand hover:bg-brand-tint/40 active:bg-gray-100'
            )}
          >
            <input type="radio" name="mcq-option" checked={chosen} onChange={() => onSelectAnswer(opt)} className="mt-1 h-4 w-4 shrink-0 focus-visible:outline-none" />
            <span className="min-w-0 whitespace-pre-line break-words select-none"><InlineCode text={opt} /></span>
          </label>
        );
      })}
    </div>
  </div>
);

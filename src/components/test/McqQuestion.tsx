'use client';

import React from 'react';

interface McqQuestionProps {
  questionText: string;
  options: string[];
  selectedAnswer?: string;
  onSelectAnswer: (val: string) => void;
}

export const McqQuestion: React.FC<McqQuestionProps> = ({
  questionText,
  options,
  selectedAnswer,
  onSelectAnswer,
}) => {
  return (
    <div className="space-y-6">
      <h2 className="text-base font-semibold text-gray-900 leading-relaxed select-none">
        {questionText}
      </h2>

      <div className="space-y-3">
        {options.map((opt, idx) => {
          const isSelected = selectedAnswer === opt;
          return (
            <label
              key={idx}
              onClick={() => onSelectAnswer(opt)}
              className={`flex items-start gap-3 p-4 rounded-lg border text-xs font-medium cursor-pointer transition-all ${
                isSelected
                  ? 'bg-[#E6FAF8] border-[#18E6D2] text-gray-900 ring-1 ring-[#18E6D2]'
                  : 'bg-white border-gray-200 text-gray-700 hover:bg-gray-50'
              }`}
            >
              <input
                type="radio"
                name="mcq-option"
                checked={isSelected}
                onChange={() => onSelectAnswer(opt)}
                className="mt-0.5 h-4 w-4 text-[#18E6D2] focus:ring-[#18E6D2]"
              />
              <span className="leading-normal">{opt}</span>
            </label>
          );
        })}
      </div>
    </div>
  );
};

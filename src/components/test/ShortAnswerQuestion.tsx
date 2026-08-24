'use client';

import React from 'react';
import { Textarea } from '@/components/ui/Textarea';

interface ShortAnswerQuestionProps {
  questionText: string;
  answer?: string;
  onAnswerChange: (val: string) => void;
}

export const ShortAnswerQuestion: React.FC<ShortAnswerQuestionProps> = ({
  questionText,
  answer = '',
  onAnswerChange,
}) => {
  return (
    <div className="space-y-6">
      <h2 className="text-base font-semibold text-gray-900 leading-relaxed select-none">
        {questionText}
      </h2>

      <Textarea
        value={answer}
        onChange={(e) => onAnswerChange(e.target.value)}
        placeholder="Type your response here..."
        rows={6}
        className="font-sans text-sm p-4"
      />
    </div>
  );
};

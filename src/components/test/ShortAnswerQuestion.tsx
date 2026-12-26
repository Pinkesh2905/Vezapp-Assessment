'use client';

import React from 'react';
import { Textarea } from '@/components/ui/Textarea';
import { QuestionText } from './QuestionText';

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
      <QuestionText text={questionText} />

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

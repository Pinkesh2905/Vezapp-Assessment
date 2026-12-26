import React from 'react';
import { Textarea } from '@/components/ui/Textarea';
import { QuestionText } from './QuestionText';

interface ShortAnswerQuestionProps {
  questionText: string;
  answer?: string;
  onAnswerChange: (val: string) => void;
}

export const ShortAnswerQuestion: React.FC<ShortAnswerQuestionProps> = ({ questionText, answer = '', onAnswerChange }) => (
  <div className="space-y-6">
    <QuestionText text={questionText} />
    <div className="max-w-3xl">
      <Textarea label="Your answer" value={answer} onChange={(e) => onAnswerChange(e.target.value)} rows={8} helperText="A few clear sentences are enough. A person reads this answer." />
    </div>
  </div>
);

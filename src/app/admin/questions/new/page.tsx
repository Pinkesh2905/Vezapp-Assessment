import React from 'react';
import { QuestionForm } from '@/components/admin/QuestionForm';

export default function NewQuestionPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-gray-900">Add New Question</h1>
        <p className="text-xs text-gray-500 mt-1">
          Create a new assessment question for MySQL, Excel, or Power BI.
        </p>
      </div>

      <QuestionForm />
    </div>
  );
}

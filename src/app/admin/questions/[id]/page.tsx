import React from 'react';
import { notFound } from 'next/navigation';
import { db } from '@/lib/db';
import { QuestionForm } from '@/components/admin/QuestionForm';

export default async function EditQuestionPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const question = await db.question.findUnique({
    where: { id },
  });

  if (!question) {
    notFound();
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-gray-900">Edit Question</h1>
        <p className="text-xs text-gray-500 mt-1">
          Update question text, validation parameters, or expected result set.
        </p>
      </div>

      <QuestionForm initialData={question} isEdit={true} />
    </div>
  );
}

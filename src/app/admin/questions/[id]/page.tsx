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

  return <QuestionForm initialData={question} isEdit />;
}

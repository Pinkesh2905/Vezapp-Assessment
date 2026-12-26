'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { Button, buttonClass } from '@/components/ui/Button';
import { Empty, ErrorNote, Loading, PageHeader } from '@/components/ui/States';
import { AnswerReview, GradeForm } from '@/components/admin/AnswerReview';
import { InlineCode } from '@/components/test/QuestionText';
import { getCategory } from '@/config/categories';
import { adminFetch } from '@/lib/admin-fetch';

export default function GradingPage() {
  const [items, setItems] = useState<any[] | null>(null);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    try {
      const data = await adminFetch('/api/grading').then((r) => r.json());
      if (!data.success) throw new Error();
      setError('');
      setItems(data.pendingResponses);
    } catch {
      setError('Could not load the answers. Check your internet and try again.');
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- first load from the server
    load();
  }, [load]);

  return (
    <div className="mx-auto max-w-5xl">
      <PageHeader
        title={items?.length ? `Grading: ${items.length} to go` : 'Grading'}
        note="Written answers, and the few queries or formulas the automatic check could not decide. A saved mark counts in the score at once."
      />
      {error && <div className="mb-6 flex flex-wrap items-center gap-3"><ErrorNote>{error}</ErrorNote><Button variant="outline" onClick={load}>Try again</Button></div>}
      {!items && !error && <Loading label="Loading answers" />}
      {items?.length === 0 && (
        <Empty title="Nothing to grade" action={<Link href="/admin/results" className={buttonClass('outline')}>See results</Link>}>
          Every submitted answer has a mark.
        </Empty>
      )}
      <ul className="space-y-5">
        {items?.map((item) => (
          <li key={item.id} className="panel p-4 sm:p-6">
            <p className="flex flex-wrap items-baseline justify-between gap-x-4 text-sm text-gray-500">
              <Link href={`/admin/candidates/${item.sessionId}`} className="inline-flex min-h-11 items-center font-semibold text-brand hover:text-brand-dark active:text-gray-950 lg:min-h-0">{item.session?.candidateName}</Link>
              <span>{getCategory(item.question.category).label}, {item.question.difficulty}</span>
            </p>
            <h2 className="mb-5 mt-2 text-[15px] font-semibold leading-relaxed text-gray-950 whitespace-pre-line break-words"><InlineCode text={item.question.questionText} /></h2>
            <AnswerReview question={item.question} response={item} />
            <div className="mt-5 border-t border-gray-200 pt-4">
              <GradeForm response={item} onSaved={() => setItems((prev) => prev?.filter((i) => i.id !== item.id) ?? null)} />
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

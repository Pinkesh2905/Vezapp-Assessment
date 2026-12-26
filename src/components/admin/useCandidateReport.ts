'use client';

import { useCallback, useEffect, useState } from 'react';
import { getPerformance, minutesTaken, outcomeOf } from '@/lib/performance';
import { adminFetch } from '@/lib/admin-fetch';

/** One candidate with questions, answers and the calculated performance */
export function useCandidateReport(id: string) {
  const [data, setData] = useState<{ session: any; place: { rank: number; of: number } } | null>(null);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    try {
      const json = await adminFetch(`/api/candidates/${id}`).then((r) => r.json());
      if (!json.success) throw new Error(json.error);
      setError('');
      setData(json);
    } catch (e: any) {
      setError(e?.message === 'Candidate session not found' ? 'This candidate no longer exists.' : 'Could not load this report. Check your internet and try again.');
    }
  }, [id]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- first load from the server
    load();
  }, [load]);

  if (!data) return { error, load, report: null };

  const { session, place } = data;
  const byQuestion = new Map<string, any>(session.responses.map((r: any) => [r.questionId, r]));
  const items = (session.testTemplate?.testQuestions ?? []).map((tq: any, i: number) => {
    const response = byQuestion.get(tq.question.id);
    return { number: i + 1, question: tq.question, response, outcome: outcomeOf(response) };
  });
  return {
    error,
    load,
    report: {
      session,
      place,
      items,
      minutes: minutesTaken(session.startedAt, session.submittedAt),
      performance: getPerformance(items.map((i: any) => i.question), session.responses),
    },
  };
}

export type ReportItem = { number: number; question: any; response: any; outcome: ReturnType<typeof outcomeOf> };

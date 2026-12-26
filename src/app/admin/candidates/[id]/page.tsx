'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { clsx } from 'clsx';
import { ArrowLeft, ChevronDown, Printer } from 'lucide-react';
import { Button, buttonClass } from '@/components/ui/Button';
import { ErrorNote, Loading, Segments } from '@/components/ui/States';
import { StatusBadge } from '@/components/ui/Badge';
import { AnswerReview, GradeForm } from '@/components/admin/AnswerReview';
import { OUTCOMES, OutcomeTag, ScoreBar, SectionTable, VerdictText } from '@/components/admin/Performance';
import { useCandidateReport, type ReportItem } from '@/components/admin/useCandidateReport';
import { InlineCode } from '@/components/test/QuestionText';
import { getCategory } from '@/config/categories';
import { PASS_MARK, describe, marks, type Outcome } from '@/lib/performance';

const Fact: React.FC<{ label: string; children: React.ReactNode }> = ({ label, children }) => (
  <div>
    <dt className="text-sm text-gray-500">{label}</dt>
    <dd className="font-semibold text-gray-950">{children}</dd>
  </div>
);

const QuestionRow: React.FC<{ item: ReportItem; open: boolean; onToggle: () => void; onSaved: () => void }> = ({ item, open, onToggle, onSaved }) => {
  const { question: q, response, outcome, number } = item;
  return (
    <li id={`q${number}`} className="scroll-mt-20">
      <button type="button" onClick={onToggle} aria-expanded={open} className="flex w-full items-start gap-3 px-4 py-3 text-left hover:bg-gray-50 active:bg-gray-100">
        <span className="w-7 shrink-0 pt-px text-sm font-semibold text-gray-500">{number}</span>
        <span className="min-w-0 flex-1">
          <span className={clsx('block text-sm font-medium text-gray-950', !open && 'line-clamp-1')}>{q.questionText.replace(/`/g, '').split('\n')[0]}</span>
          <span className="mt-0.5 block text-xs text-gray-500">{getCategory(q.category).label}, {q.difficulty}</span>
        </span>
        <OutcomeTag outcome={outcome} />
        <ChevronDown className={clsx('mt-0.5 h-4 w-4 shrink-0 text-gray-400', open && 'rotate-180')} aria-hidden="true" />
      </button>

      {open && (
        <div className="space-y-5 border-t border-gray-100 px-4 pb-5 pt-4 sm:pl-14">
          <p className="max-w-3xl text-[15px] leading-relaxed text-gray-950 whitespace-pre-line break-words"><InlineCode text={q.questionText} /></p>
          <AnswerReview question={q} response={response} />
          {response?.manualNotes && <p className="text-sm text-gray-700">Your note: {response.manualNotes}</p>}
          {response && outcome === 'to_grade' && (
            <div className="border-t border-gray-200 pt-4">
              <h4 className="mb-2 text-sm font-semibold text-gray-950">Give the mark</h4>
              <GradeForm response={response} onSaved={onSaved} />
            </div>
          )}
          {response && outcome !== 'to_grade' && outcome !== 'blank' && (
            <details className="border-t border-gray-200 pt-3">
              <summary className="inline-flex min-h-11 items-center text-sm font-semibold text-brand hover:text-brand-dark lg:min-h-9">Change the mark or add a note</summary>
              <div className="pt-2"><GradeForm response={response} onSaved={onSaved} /></div>
            </details>
          )}
        </div>
      )}
    </li>
  );
};

export default function CandidateReportPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = React.use(params);
  const { report, error, load } = useCandidateReport(id);
  const [filter, setFilter] = useState<Outcome | 'all'>('all');
  const [open, setOpen] = useState<Set<number>>(new Set());

  const back = (
    <Link href="/admin/results" className={buttonClass('ghost', 'sm', '-ml-3')}>
      <ArrowLeft className="h-4 w-4" aria-hidden="true" /> Results
    </Link>
  );

  if (!report) {
    return (
      <div className="mx-auto max-w-5xl space-y-4">
        {back}
        {error ? (
          <div className="flex flex-wrap items-center gap-3"><ErrorNote>{error}</ErrorNote><Button variant="outline" onClick={load}>Try again</Button></div>
        ) : (
          <Loading label="Loading report" rows={6} />
        )}
      </div>
    );
  }

  const { session, performance: p, place, minutes, items } = report;
  const finished = session.status === 'completed';
  const shown = items.filter((i: ReportItem) => filter === 'all' || i.outcome === filter);

  const toggle = (n: number) =>
    setOpen((prev) => {
      const next = new Set(prev);
      if (!next.delete(n)) next.add(n);
      return next;
    });
  const jumpTo = (n: number) => {
    setFilter('all');
    setOpen((prev) => new Set(prev).add(n));
    setTimeout(() => document.getElementById(`q${n}`)?.scrollIntoView({ block: 'start' }), 30);
  };

  return (
    <div className="mx-auto max-w-5xl">
      <div className="mb-3 flex items-center justify-between gap-3">
        {back}
        {finished && (
          <Link href={`/admin/candidates/${session.id}/print`} className={buttonClass('outline', 'sm')}>
            <Printer className="h-4 w-4" aria-hidden="true" /> Print or PDF
          </Link>
        )}
      </div>

      <header className="mb-5">
        <h1 className="text-[26px] font-extrabold leading-tight text-gray-950 break-words sm:text-[32px]">{session.candidateName}</h1>
        <p className="mt-1 text-sm text-gray-500 break-words">
          {[session.roleAppliedFor, session.testTemplate?.name, session.candidateEmail].filter(Boolean).join(', ')}
        </p>
      </header>

      {!finished ? (
        <div className="panel flex flex-wrap items-center gap-3 p-5 text-sm text-gray-700">
          <StatusBadge status={session.status} />
          {session.status === 'in_progress' ? 'The score appears here when the candidate submits or the time runs out.' : 'The candidate has not opened the test yet.'}
        </div>
      ) : (
        <>
          <section aria-label="Summary" className="panel mb-6 grid lg:grid-cols-[320px_1fr]">
            <div className="border-b border-gray-200 p-5 lg:border-b-0 lg:border-r">
              <p className="flex items-baseline gap-3">
                <span className="text-5xl font-bold leading-none tracking-tight text-gray-950">{p.percent}%</span>
                <VerdictText percent={p.percent} className="text-lg" />
              </p>
              <div className="mb-2 mt-5"><ScoreBar tally={p} label="Total score" size="lg" /></div>
              <p className="flex justify-between text-sm text-gray-600">
                <span>{marks(p.earned)} of {p.total} marks</span>
                <span>Pass mark {PASS_MARK}%</span>
              </p>
            </div>
            <div className="p-5">
              <ul className="space-y-1 text-[15px] leading-relaxed text-gray-900">
                {describe(p).map((line) => <li key={line}>{line}</li>)}
              </ul>
              {p.toGrade > 0 && (
                <Button className="mt-3" size="sm" onClick={() => { setFilter('to_grade'); setOpen(new Set(items.filter((i: ReportItem) => i.outcome === 'to_grade').map((i: ReportItem) => i.number))); document.getElementById('questions')?.scrollIntoView(); }}>
                  Grade {p.toGrade === 1 ? 'this answer' : `these ${p.toGrade} answers`}
                </Button>
              )}
              <dl className="mt-5 grid grid-cols-2 gap-x-4 gap-y-3 border-t border-gray-100 pt-4 sm:grid-cols-4">
                <Fact label="Place in this test">{place.of > 1 ? `${place.rank} of ${place.of}` : 'Only one so far'}</Fact>
                <Fact label="Time used">{minutes} of {session.testTemplate.timeLimitMinutes} min</Fact>
                <Fact label="Left the test page">
                  <span className={session.tabSwitchCount > 0 ? 'text-half' : ''}>{session.tabSwitchCount === 0 ? 'Never' : session.tabSwitchCount === 1 ? '1 time' : `${session.tabSwitchCount} times`}</span>
                </Fact>
                <Fact label="Submitted">{new Date(session.submittedAt).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })}</Fact>
              </dl>
            </div>
          </section>

          <section className="panel mb-8 px-5 pb-2 pt-4">
            <h2 className="mb-1 text-lg font-bold text-gray-950">Score by section</h2>
            <SectionTable sections={p.sections} levels={p.levels} />
          </section>

          <section id="questions" className="scroll-mt-20">
            <h2 className="mb-3 text-lg font-bold text-gray-950">Answers</h2>
            <div className="mb-3 flex flex-wrap gap-1.5" aria-label="Go to a question">
              {items.map((i: ReportItem) => (
                <button key={i.number} type="button" onClick={() => jumpTo(i.number)} title={`Question ${i.number}: ${OUTCOMES[i.outcome].label}`} aria-label={`Question ${i.number}, ${OUTCOMES[i.outcome].label}`} className={clsx('flex h-11 w-11 flex-col items-center justify-center rounded-sm text-xs font-semibold leading-tight hover:outline hover:outline-1 hover:outline-gray-900 active:translate-y-px', OUTCOMES[i.outcome].box)}>
                  <span>{i.number}</span>
                  <span aria-hidden="true">{OUTCOMES[i.outcome].sign}</span>
                </button>
              ))}
            </div>
            <Segments
              label="Show answers"
              value={filter}
              onChange={setFilter}
              options={[
                { value: 'all' as const, label: 'All', count: p.total },
                ...(Object.keys(OUTCOMES) as Outcome[]).filter((o) => p.counts[o] > 0).map((o) => ({ value: o, label: OUTCOMES[o].label, count: p.counts[o] })),
              ]}
            />
            {shown.length > 0 ? (
              <ol className="panel mt-3 divide-y divide-gray-200">
                {shown.map((i: ReportItem) => (
                  <QuestionRow key={i.question.id} item={i} open={open.has(i.number)} onToggle={() => toggle(i.number)} onSaved={load} />
                ))}
              </ol>
            ) : (
              <p className="panel mt-3 px-4 py-6 text-sm text-gray-600">No answers left here. <button type="button" onClick={() => setFilter('all')} className="font-semibold text-brand hover:text-brand-dark">Show all</button></p>
            )}
          </section>
        </>
      )}
    </div>
  );
}

'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, Printer } from 'lucide-react';
import { Logo } from '@/components/brand/Logo';
import { Button, buttonClass } from '@/components/ui/Button';
import { ErrorNote, Loading, Segments } from '@/components/ui/States';
import { OutcomeTag, ScoreBar, SectionTable, VerdictText } from '@/components/admin/Performance';
import { useCandidateReport, type ReportItem } from '@/components/admin/useCandidateReport';
import { BRANDING } from '@/config/branding';
import { getCategory } from '@/config/categories';
import { describe, marks } from '@/lib/performance';

export default function CandidatePrintPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = React.use(params);
  const { report, error } = useCandidateReport(id);
  const [view, setView] = useState<'summary' | 'full'>('summary');

  if (!report) return <div className="mx-auto max-w-3xl">{error ? <ErrorNote>{error}</ErrorNote> : <Loading label="Loading report" rows={6} />}</div>;

  const { session, performance: p, place, minutes, items } = report;
  const notes = items.filter((i: ReportItem) => i.response?.manualNotes);

  return (
    <div className="mx-auto max-w-3xl print:max-w-none">
      <div className="no-print mb-4 flex flex-wrap items-center justify-between gap-3">
        <Link href={`/admin/candidates/${id}`} className={buttonClass('ghost', 'sm', '-ml-3')}><ArrowLeft className="h-4 w-4" aria-hidden="true" /> Report</Link>
        <div className="flex flex-wrap items-center gap-2">
          <Segments label="What to print" value={view} onChange={setView} options={[{ value: 'summary', label: 'One page' }, { value: 'full', label: 'With all answers' }]} />
          <Button onClick={() => window.print()} icon={<Printer className="h-4 w-4" aria-hidden="true" />}>Print or save PDF</Button>
        </div>
      </div>

      <article className="panel p-5 sm:p-8 print:border-0 print:p-0">
        <header className="mb-5 flex items-center justify-between gap-4 border-b border-gray-900 pb-4">
          <Logo className="h-10" />
          <p className="text-right text-sm text-gray-600">Candidate test report<br />{session.submittedAt ? new Date(session.submittedAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' }) : 'Not submitted'}</p>
        </header>

        <h1 className="text-2xl font-bold text-gray-950 break-words">{session.candidateName}</h1>
        <p className="mt-0.5 text-sm text-gray-600 break-words">{[session.roleAppliedFor, session.testTemplate?.name, session.candidateEmail].filter(Boolean).join(', ')}</p>

        <div className="mt-5 grid gap-5 sm:grid-cols-[230px_1fr] print:grid-cols-[230px_1fr]">
          <div>
            <p className="flex items-baseline gap-3"><span className="text-4xl font-bold leading-none text-gray-950">{p.percent}%</span><VerdictText percent={p.percent} /></p>
            <div className="mb-1.5 mt-3"><ScoreBar tally={p} label="Total score" size="lg" /></div>
            <p className="text-sm text-gray-600">{marks(p.earned)} of {p.total} marks</p>
          </div>
          <div className="text-sm leading-relaxed text-gray-900">
            {describe(p).map((line) => <p key={line}>{line}</p>)}
            <p className="mt-2 text-gray-600">
              {place.of > 1 && `Place ${place.rank} of ${place.of} in this test. `}
              Used {minutes} of {session.testTemplate.timeLimitMinutes} minutes. {session.tabSwitchCount === 0 ? 'Never left the test page.' : `Left the test page ${session.tabSwitchCount} ${session.tabSwitchCount === 1 ? 'time' : 'times'}.`}
            </p>
          </div>
        </div>

        <div className="mt-6"><SectionTable sections={p.sections} levels={p.levels} /></div>

        {notes.length > 0 && (
          <section className="mt-5 text-sm">
            <h2 className="mb-1 font-bold text-gray-950">Interviewer notes</h2>
            {notes.map((i: ReportItem) => <p key={i.number} className="text-gray-800">Question {i.number}: {i.response.manualNotes}</p>)}
          </section>
        )}

        <section className="mt-7 break-inside-avoid border-t border-gray-300 pt-4 text-sm">
          <h2 className="mb-3 font-bold text-gray-950">Decision</h2>
          <div className="flex flex-wrap gap-x-8 gap-y-2 text-gray-900">
            {['Hire', 'Next round', 'Hold', 'Reject'].map((d) => <span key={d} className="flex items-center gap-2"><span className="h-4 w-4 border border-gray-700" />{d}</span>)}
          </div>
          <div className="mt-10 grid grid-cols-2 gap-8 text-gray-600">
            <p className="border-t border-gray-500 pt-1">Interviewer</p>
            <p className="border-t border-gray-500 pt-1">Date</p>
          </div>
        </section>
        <p className="mt-5 text-xs text-gray-500">{BRANDING.companyName}. Confidential.</p>

        {view === 'full' && (
          <section className="mt-8 break-before-page">
            <h2 className="mb-2 text-lg font-bold text-gray-950">All answers</h2>
            <ol className="divide-y divide-gray-200 border-t border-gray-300">
              {items.map((i: ReportItem) => (
                <li key={i.number} className="break-inside-avoid py-3 text-sm">
                  <p className="flex items-start justify-between gap-3">
                    <span className="text-gray-500">{i.number}. {getCategory(i.question.category).label}, {i.question.difficulty}</span>
                    <OutcomeTag outcome={i.outcome} />
                  </p>
                  <p className="mt-1 text-gray-950 whitespace-pre-line break-words">{i.question.questionText.replace(/`/g, '')}</p>
                  <p className="mt-2 text-gray-600">Answer: <span className="text-gray-950 whitespace-pre-wrap break-words">{i.response?.answer?.trim() || 'Not answered'}</span></p>
                  {i.question.correctAnswer && i.outcome !== 'right' && <p className="mt-1 text-gray-600">Right answer: <span className="text-gray-950 whitespace-pre-line break-words">{i.question.correctAnswer}</span></p>}
                </li>
              ))}
            </ol>
          </section>
        )}
      </article>
    </div>
  );
}

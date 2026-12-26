import React from 'react';
import Link from 'next/link';
import { ChevronRight, ClipboardCheck, Link2, Plus, Timer } from 'lucide-react';
import { requireAdminPage } from '@/lib/admin-guard';
import { db } from '@/lib/db';
import { finalizeOverdueSessions } from '@/lib/test-session';
import { getPerformance } from '@/lib/performance';
import { BigV } from '@/components/brand/BigV';
import { ScoreBar } from '@/components/admin/Performance';
import { StatusBadge, statusOf } from '@/components/ui/Badge';
import { buttonClass } from '@/components/ui/Button';
import { Empty } from '@/components/ui/States';

export const dynamic = 'force-dynamic';

export default async function AdminHomePage() {
  await requireAdminPage();
  await finalizeOverdueSessions();
  const [questions, tests, toGrade, taking, waiting, latest] = await Promise.all([
    db.question.count(),
    db.testTemplate.count(),
    db.candidateResponse.count({ where: { needsManualReview: true, manualScore: null } }),
    db.testSession.count({ where: { status: 'in_progress' } }),
    db.testSession.count({ where: { status: 'not_started', expiresAt: { gt: new Date() } } }),
    db.testSession.findMany({
      take: 6,
      orderBy: { createdAt: 'desc' },
      include: {
        testTemplate: { select: { name: true, testQuestions: { select: { question: { select: { id: true, category: true, difficulty: true } } } } } },
        responses: { select: { questionId: true, answer: true, autoScore: true, manualScore: true, needsManualReview: true } },
      },
    }),
  ]);

  const hour = Number(new Date().toLocaleString('en-US', { hour: 'numeric', hourCycle: 'h23', timeZone: 'Asia/Kolkata' }));
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';

  const now = [
    { count: toGrade, text: toGrade === 1 ? 'answer to grade' : 'answers to grade', href: '/admin/grading', icon: ClipboardCheck, tile: 'bg-[#fff3da] text-[#a86200]' },
    { count: taking, text: taking === 1 ? 'candidate taking a test now' : 'candidates taking a test now', href: '/admin/candidates', icon: Timer, tile: 'bg-brand-tint text-brand' },
    { count: waiting, text: waiting === 1 ? 'link not opened yet' : 'links not opened yet', href: '/admin/candidates', icon: Link2, tile: 'bg-[#f1e9ff] text-[#7c3aed]' },
  ];

  return (
    <div className="mx-auto max-w-[1000px]">
      <section className="relative mb-5 overflow-hidden rounded-2xl border border-white bg-[linear-gradient(120deg,#ffffff_10%,#c9f5ee)] px-6 py-7 shadow-card sm:px-9 sm:py-9">
        <BigV className="absolute right-9 top-1/2 w-[150px] -translate-y-1/2 text-logo max-sm:right-5 max-sm:top-7 max-sm:w-[84px] max-sm:translate-y-0" />
        <h1 className="relative text-[32px] font-extrabold leading-[1.08] tracking-[-0.04em] text-gray-950 max-sm:max-w-[180px] sm:text-[44px]">{greeting}</h1>
        <Link href="/admin/candidates?new=1" className={buttonClass('primary', 'md', 'relative mt-5')}><Plus className="h-4 w-4" aria-hidden="true" /> New test link</Link>
      </section>

      <ul className="mb-9 grid gap-3 sm:grid-cols-3 sm:gap-5">
        {now.map(({ count, text, href, icon: Icon, tile }) => (
          <li key={text}>
            <Link href={href} className="flex h-full items-center gap-4 rounded-xl border border-gray-100 bg-white p-4 shadow-card transition-[transform,box-shadow] duration-200 hover:-translate-y-0.5 hover:shadow-raised active:translate-y-0 sm:p-5">
              <span className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-lg ${tile}`}><Icon className="h-[22px] w-[22px]" aria-hidden="true" /></span>
              <span>
                <span className="block text-[28px] font-extrabold leading-none text-gray-950">{count}</span>
                <span className="mt-1.5 block text-sm leading-snug text-gray-600">{text}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>

      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-lg font-bold text-gray-950">Latest candidates</h2>
        <Link href="/admin/results" className={buttonClass('ghost', 'sm', '-mr-3')}>All results</Link>
      </div>
      {latest.length === 0 ? (
        <Empty title="No candidates yet">Create a test link and send it to your first candidate.</Empty>
      ) : (
        <ul className="panel divide-y divide-gray-200">
          {latest.map((s) => {
            const p = getPerformance(s.testTemplate.testQuestions.map((q) => q.question), s.responses);
            const done = s.status === 'completed';
            return (
              <li key={s.id}>
                <Link href={done ? `/admin/candidates/${s.id}` : '/admin/candidates'} className="group flex items-center gap-4 px-4 py-3 transition-colors duration-150 hover:bg-brand-tint active:bg-gray-200">
                  <span className="min-w-0 flex-1">
                    <span className="block font-semibold text-gray-950 break-words">{s.candidateName}</span>
                    <span className="block truncate text-sm text-gray-500">{s.testTemplate.name}</span>
                  </span>
                  {done ? (
                    <>
                      <span className="w-40 max-sm:hidden"><ScoreBar tally={p} label="Total score" /></span>
                      <span className="w-12 text-right text-lg font-bold text-gray-950">{p.percent}%</span>
                    </>
                  ) : (
                    <StatusBadge status={statusOf(s)} />
                  )}
                  <ChevronRight className="h-4 w-4 shrink-0 text-gray-400 transition-transform duration-150 group-hover:translate-x-1" aria-hidden="true" />
                </Link>
              </li>
            );
          })}
        </ul>
      )}

      <p className="mt-6 text-sm text-gray-600">
        <Link href="/admin/questions" className="font-semibold text-brand hover:text-brand-dark">{questions} questions</Link> in the bank, used in{' '}
        <Link href="/admin/tests" className="font-semibold text-brand hover:text-brand-dark">{tests} tests</Link>.
      </p>
    </div>
  );
}

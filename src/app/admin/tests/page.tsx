import React from 'react';
import Link from 'next/link';
import { Plus } from 'lucide-react';
import { requireAdminPage } from '@/lib/admin-guard';
import { db } from '@/lib/db';
import { SectionCounts } from '@/components/admin/SectionCounts';
import { Badge } from '@/components/ui/Badge';
import { buttonClass } from '@/components/ui/Button';
import { Empty, PageHeader } from '@/components/ui/States';

export const dynamic = 'force-dynamic';

export default async function TestsPage() {
  await requireAdminPage();
  const tests = await db.testTemplate.findMany({
    orderBy: { createdAt: 'desc' },
    include: { testQuestions: { select: { question: { select: { category: true } } } }, _count: { select: { sessions: true } } },
  });
  const add = <Link href="/admin/tests/new" className={buttonClass()}><Plus className="h-4 w-4" aria-hidden="true" /> New test</Link>;

  return (
    <div className="mx-auto max-w-[1000px]">
      <PageHeader title="Tests" note="Everyone given the same test gets the same questions, so their scores can be compared." action={add} />
      {tests.length === 0 ? (
        <Empty title="No tests yet" action={add}>Choose how many questions you want from each section.</Empty>
      ) : (
        <ul className="panel divide-y divide-gray-200">
          {tests.map((t) => {
            const counts: Record<string, number> = {};
            for (const q of t.testQuestions) counts[q.question.category] = (counts[q.question.category] ?? 0) + 1;
            return (
              <li key={t.id} className="grid gap-x-8 gap-y-2 p-4 sm:grid-cols-[1fr_170px]">
                <div className="min-w-0">
                  <h2 className="font-semibold text-gray-950">{t.name} {!t.isActive && <Badge>Off</Badge>}</h2>
                  {t.description && <p className="mt-0.5 text-sm text-gray-600">{t.description}</p>}
                  <p className="mt-2 text-sm text-gray-500"><SectionCounts counts={counts} /></p>
                </div>
                <p className="text-sm text-gray-700 max-sm:flex max-sm:gap-4">
                  <span className="sm:block">{t.testQuestions.length} questions</span>
                  <span className="sm:block">{t.timeLimitMinutes} minutes</span>
                  <span className="sm:block">{t._count.sessions} {t._count.sessions === 1 ? 'candidate' : 'candidates'}</span>
                </p>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

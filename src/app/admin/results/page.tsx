'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { Button, buttonClass } from '@/components/ui/Button';
import { StatusBadge } from '@/components/ui/Badge';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Empty, ErrorNote, Loading, PageHeader } from '@/components/ui/States';
import { ScoreBar, ScoreLegend, VerdictText } from '@/components/admin/Performance';
import { marks, type Performance } from '@/lib/performance';
import { adminFetch } from '@/lib/admin-fetch';

interface Result {
  id: string;
  candidateName: string;
  candidateEmail: string | null;
  roleAppliedFor: string | null;
  templateId: string;
  templateName: string;
  timeLimitMinutes: number;
  status: string;
  createdAt: string;
  timeTakenMinutes: number;
  tabSwitchCount: number;
  performance: Performance;
}

const LeftPage: React.FC<{ count: number }> = ({ count }) =>
  count > 0 ? <span className="font-semibold text-half">{count} {count === 1 ? 'time' : 'times'}</span> : <span className="text-gray-500">Never</span>;

/** Everyone who took the same test, best score first. Only then is comparing them fair. */
const TestGroup: React.FC<{ rows: Result[] }> = ({ rows }) => {
  const { templateName, timeLimitMinutes, performance } = rows[0];
  const place = (r: Result) => rows.findIndex((x) => x.performance.earned === r.performance.earned) + 1;
  const sections = performance.sections;

  return (
    <section className="mb-10">
      <div className="mb-3 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h2 className="text-lg font-bold text-gray-950">{templateName}</h2>
        <p className="text-sm text-gray-500">
          {performance.total} questions, {timeLimitMinutes} minutes, {rows.length} finished
        </p>
      </div>

      {/* Wide screens: one row per candidate, sections line up for comparing */}
      <div className="panel max-xl:hidden">
        <table className="w-full table-fixed border-collapse text-sm">
          <thead>
            <tr className="border-b border-gray-200 text-left text-xs text-gray-500 [&>th]:px-2 [&>th]:py-2.5 [&>th]:font-medium">
              <th className="w-10 !pl-4">#</th>
              <th className="w-[19%]">Candidate</th>
              <th className="w-[17%]">Score</th>
              {sections.map((s) => (
                <th key={s.id} title={s.label}>{s.short}</th>
              ))}
              <th className="w-20">Time</th>
              <th className="w-24">Left the page</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {rows.map((r) => (
              <tr key={r.id} className="relative hover:bg-gray-50 active:bg-gray-100 [&>td]:px-2 [&>td]:py-3.5 [&>td]:align-top">
                <td className="!pl-4 font-semibold text-gray-500">{place(r)}</td>
                <td>
                  <Link href={`/admin/candidates/${r.id}`} className="font-semibold text-gray-950 break-words after:absolute after:inset-0">
                    {r.candidateName}
                  </Link>
                  {r.roleAppliedFor && <span className="block text-gray-500">{r.roleAppliedFor}</span>}
                </td>
                <td className="!pr-5">
                  <span className="mb-1.5 flex items-baseline gap-2">
                    <span className="text-xl font-bold leading-none text-gray-950">{r.performance.percent}%</span>
                    <VerdictText percent={r.performance.percent} />
                  </span>
                  <ScoreBar tally={r.performance} label="Total score" />
                  {r.performance.toGrade > 0 && <span className="mt-1.5 block text-xs text-half">{r.performance.toGrade} to grade, up to {r.performance.bestPercent}%</span>}
                </td>
                {sections.map((s) => {
                  const mine = r.performance.sections.find((x) => x.id === s.id) ?? s;
                  return (
                    <td key={s.id}>
                      <span className="mb-1.5 block font-medium leading-5 text-gray-900">{marks(mine.earned)}/{mine.total}</span>
                      <ScoreBar tally={mine} label={s.label} size="sm" />
                    </td>
                  );
                })}
                <td className="text-gray-700">{r.timeTakenMinutes} min</td>
                <td><LeftPage count={r.tabSwitchCount} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Phones and tablets: one block per candidate */}
      <ol className="grid gap-3 md:grid-cols-2 xl:hidden">
        {rows.map((r) => (
          <li key={r.id} className="panel relative p-4 active:bg-gray-50">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <Link href={`/admin/candidates/${r.id}`} className="font-semibold text-gray-950 break-words after:absolute after:inset-0">
                  {place(r)}. {r.candidateName}
                </Link>
                {r.roleAppliedFor && <p className="text-sm text-gray-500">{r.roleAppliedFor}</p>}
              </div>
              <div className="shrink-0 text-right">
                <p className="text-2xl font-bold leading-7 text-gray-950">{r.performance.percent}%</p>
                <VerdictText percent={r.performance.percent} className="text-sm" />
              </div>
            </div>
            <div className="mt-3"><ScoreBar tally={r.performance} label="Total score" /></div>
            {r.performance.toGrade > 0 && <p className="mt-2 text-sm text-half">{r.performance.toGrade} to grade, up to {r.performance.bestPercent}%</p>}
            <dl className="mt-4 grid grid-cols-[auto_1fr_auto] items-center gap-x-3 gap-y-2 text-sm">
              {r.performance.sections.map((s) => (
                <React.Fragment key={s.id}>
                  <dt className="text-gray-600">{s.short}</dt>
                  <dd><ScoreBar tally={s} label={s.label} size="sm" /></dd>
                  <dd className="text-right font-medium text-gray-900">{marks(s.earned)}/{s.total}</dd>
                </React.Fragment>
              ))}
            </dl>
            <p className="mt-4 flex flex-wrap gap-x-5 text-sm text-gray-500">
              <span>Time <span className="text-gray-800">{r.timeTakenMinutes} min</span></span>
              <span>Left the page <LeftPage count={r.tabSwitchCount} /></span>
            </p>
          </li>
        ))}
      </ol>
    </section>
  );
};

export default function ResultsPage() {
  const [results, setResults] = useState<Result[] | null>(null);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [test, setTest] = useState('all');

  const load = useCallback(async () => {
    try {
      const data = await adminFetch('/api/results').then((r) => r.json());
      if (!data.success) throw new Error();
      setError('');
      setResults(data.results);
    } catch {
      setError('Could not load the results. Check your internet and try again.');
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- first load from the server
    load();
  }, [load]);

  const term = search.trim().toLowerCase();
  const shown = (results ?? []).filter(
    (r) => (test === 'all' || r.templateId === test) && (!term || `${r.candidateName} ${r.candidateEmail ?? ''}`.toLowerCase().includes(term))
  );
  const groups = new Map<string, Result[]>();
  for (const r of shown.filter((x) => x.status === 'completed')) groups.set(r.templateId, [...(groups.get(r.templateId) ?? []), r]);
  const unfinished = shown.filter((r) => r.status !== 'completed');
  const tests = [...new Map((results ?? []).map((r) => [r.templateId, r.templateName]))];

  return (
    <div className="mx-auto max-w-[1280px]">
      <PageHeader title="Results" note="Candidates are ranked inside each test, best score first. Open a name to see every answer." />

      {error && (
        <div className="mb-6 flex flex-wrap items-center gap-3">
          <ErrorNote>{error}</ErrorNote>
          <Button variant="outline" onClick={load}>Try again</Button>
        </div>
      )}
      {!results && !error && <Loading label="Loading results" />}

      {results && results.length === 0 && (
        <Empty title="No results yet" action={<Link href="/admin/candidates" className={buttonClass()}>Create a test link</Link>}>
          Send a test link to a candidate. The score appears here as soon as the test is submitted.
        </Empty>
      )}

      {results && results.length > 0 && (
        <>
          <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="sm:w-64"><Input type="search" aria-label="Search by name or email" placeholder="Search by name or email" value={search} onChange={(e) => setSearch(e.target.value)} /></div>
            {tests.length > 1 && (
              <div className="sm:w-72"><Select aria-label="Test" value={test} onChange={(e) => setTest(e.target.value)} options={[{ value: 'all', label: 'All tests' }, ...tests.map(([value, label]) => ({ value, label }))]} /></div>
            )}
          </div>

          {groups.size > 0 && <ScoreLegend className="mb-5" />}
          {[...groups].map(([id, rows]) => (
            <TestGroup key={id} rows={rows.sort((a, b) => b.performance.earned - a.performance.earned || a.timeTakenMinutes - b.timeTakenMinutes)} />
          ))}
          {shown.length === 0 && <Empty title="No candidate matches">Change the search or choose another test.</Empty>}

          {unfinished.length > 0 && (
            <section>
              <h2 className="mb-3 text-lg font-bold text-gray-950">Not finished</h2>
              <ul className="panel divide-y divide-gray-100">
                {unfinished.map((r) => (
                  <li key={r.id} className="flex items-center justify-between gap-4 px-4 py-3 text-sm">
                    <span className="min-w-0">
                      <span className="block font-semibold text-gray-950 break-words">{r.candidateName}</span>
                      <span className="block text-gray-500">{r.templateName}</span>
                    </span>
                    <StatusBadge status={r.status} />
                  </li>
                ))}
              </ul>
            </section>
          )}
        </>
      )}
    </div>
  );
}

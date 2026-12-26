'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Button, buttonClass } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Textarea } from '@/components/ui/Textarea';
import { ErrorNote, PageHeader } from '@/components/ui/States';
import { CATEGORIES } from '@/config/categories';
import { ArrowLeft } from 'lucide-react';
import { adminFetch } from '@/lib/admin-fetch';

type Bank = Record<string, Record<string, number>>;

/** Rough working time per question, used only for the time suggestion */
const MINUTES: Record<string, number> = { mysql_practical: 4, excel_formula: 2.5, logical_thinking: 2 };

export default function NewTestTemplatePage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [bank, setBank] = useState<Bank | null>(null);

  const [name, setName] = useState('Data Analyst Skill Assessment');
  const [description, setDescription] = useState('MySQL, Excel, Looker Studio, logical thinking and use of AI.');
  const [timeLimitMinutes, setTimeLimitMinutes] = useState(60);
  const [difficulty, setDifficulty] = useState('mixed');
  const [counts, setCounts] = useState<Record<string, number>>(() =>
    Object.fromEntries(CATEGORIES.map((c) => [c.id, c.defaultCount]))
  );

  useEffect(() => {
    adminFetch('/api/tests')
      .then((res) => res.json())
      .then((data) => {
        if (data.success) setBank(data.bank);
      })
      .catch(() => setError('Could not load the question bank. Please refresh the page.'));
  }, []);

  const available = (id: string) => {
    const levels = bank?.[id];
    if (!levels) return 0;
    return difficulty === 'mixed' ? levels.easy + levels.medium + levels.hard : levels[difficulty];
  };

  const totalQuestions = Object.values(counts).reduce((a, b) => a + b, 0);
  const suggestedMinutes = Math.ceil(CATEGORIES.reduce((m, c) => m + counts[c.id] * (MINUTES[c.id] ?? 1.25), 0) / 5) * 5;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const res = await adminFetch('/api/tests', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, description, timeLimitMinutes, difficulty, counts }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Failed to create test template');
      }

      router.push('/admin/tests');
      router.refresh();
    } catch (err: any) {
      setError(err.message || 'Error creating test template');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="mx-auto max-w-3xl">
      <Link href="/admin/tests" className={buttonClass('ghost', 'sm', '-ml-3 mb-2')}><ArrowLeft className="h-4 w-4" aria-hidden="true" /> Tests</Link>
      <PageHeader title="New test" note="Choose how many questions each section gets. They are picked at random from the question bank." />
      {error && <ErrorNote className="mb-5">{error}</ErrorNote>}

      <div className="panel space-y-5 p-4 sm:p-6">
        <Input label="Name" value={name} onChange={(e) => setName(e.target.value)} required />
        <Textarea label="Description" value={description} onChange={(e) => setDescription(e.target.value)} rows={2} />
        <div className="grid gap-5 sm:grid-cols-2">
          <Select
            label="Difficulty"
            value={difficulty}
            onChange={(e) => setDifficulty(e.target.value)}
            options={[
              { label: 'Mixed (easy, medium, hard)', value: 'mixed' },
              { label: 'Easy only', value: 'easy' },
              { label: 'Medium only', value: 'medium' },
              { label: 'Hard only', value: 'hard' },
            ]}
          />
          <Input
            label="Time in minutes"
            type="number"
            inputMode="numeric"
            min={5}
            max={300}
            value={timeLimitMinutes}
            onChange={(e) => setTimeLimitMinutes(Number(e.target.value))}
            helperText={`About ${suggestedMinutes} minutes suit these questions`}
            required
          />
        </div>
      </div>

      <h2 className="mb-3 mt-8 text-lg font-bold text-gray-950">Questions per section</h2>
      <div className="panel divide-y divide-gray-200">
        {CATEGORIES.map((c) => (
          <div key={c.id} className="flex items-center justify-between gap-4 px-4 py-3 sm:px-6">
            <label htmlFor={`count-${c.id}`} className="min-w-0">
              <span className="block font-medium text-gray-950">{c.label}</span>
              <span className="block text-sm text-gray-500">{c.helperText}{bank && `. ${available(c.id)} in the bank`}</span>
            </label>
            <div className="w-20 shrink-0">
              <Input
                id={`count-${c.id}`}
                type="number"
                inputMode="numeric"
                min={0}
                max={bank ? available(c.id) : undefined}
                value={counts[c.id]}
                onChange={(e) => setCounts({ ...counts, [c.id]: Math.max(0, Math.floor(Number(e.target.value)) || 0) })}
                className="text-right"
              />
            </div>
          </div>
        ))}
      </div>

      <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
        <p className="font-semibold text-gray-950">{totalQuestions} questions in {timeLimitMinutes} minutes</p>
        <Button type="submit" isLoading={loading} disabled={totalQuestions === 0} className="max-sm:w-full">Create test</Button>
      </div>
    </form>
  );
}

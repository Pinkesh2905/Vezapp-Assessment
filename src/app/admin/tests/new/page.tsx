'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Textarea } from '@/components/ui/Textarea';
import { Card } from '@/components/ui/Card';
import { CATEGORIES } from '@/config/categories';
import { ArrowLeft, Save, Sparkles } from 'lucide-react';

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
    fetch('/api/tests')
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
      const res = await fetch('/api/tests', {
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
    <form onSubmit={handleSubmit} className="space-y-8 max-w-3xl mx-auto">
      <div className="flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-3">
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={() => router.back()}
          className="w-full sm:w-auto justify-start"
          icon={<ArrowLeft className="w-4 h-4" />}
        >
          Back to Templates
        </Button>
        <Button
          type="submit"
          isLoading={loading}
          className="w-full sm:w-auto justify-center"
          icon={<Save className="w-4 h-4" />}
        >
          Generate Test Template
        </Button>
      </div>

      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-gray-950 tracking-tight">
          Create Test Template
        </h1>
        <p className="text-xs sm:text-sm text-gray-500 font-normal mt-1">
          Choose how many questions each section gets. They are picked at random from the question bank.
        </p>
      </div>

      {error && (
        <div className="p-4 bg-rose-50 border border-rose-200 text-rose-700 text-xs rounded-2xl font-semibold flex items-center gap-2">
          <span>⚠️</span>
          <span>{error}</span>
        </div>
      )}

      <Card title="General Template Details">
        <div className="space-y-5">
          <Input
            label="Template Name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Senior Data Analyst Assessment"
            required
          />

          <Textarea
            label="Description / Purpose"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Brief instructions or scope for interviewers..."
            rows={2}
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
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
              label="Total Time Limit (Minutes)"
              type="number"
              min={5}
              max={300}
              value={timeLimitMinutes}
              onChange={(e) => setTimeLimitMinutes(Number(e.target.value))}
              helperText={`Suggested for these questions: about ${suggestedMinutes} minutes`}
              required
            />
          </div>
        </div>
      </Card>

      <Card title="Section Question Distribution">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          {CATEGORIES.map((c, i) => (
            <Input
              key={c.id}
              label={`${i + 1}. ${c.label}`}
              type="number"
              min={0}
              max={bank ? available(c.id) : undefined}
              value={counts[c.id]}
              onChange={(e) => setCounts({ ...counts, [c.id]: Math.max(0, Math.floor(Number(e.target.value)) || 0) })}
              helperText={bank ? `${available(c.id)} available. ${c.helperText}` : c.helperText}
            />
          ))}
        </div>

        <div className="mt-6 p-5 bg-[#EDFAF8] border border-teal-100 rounded-2xl flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#D6F5F1] text-[#0DB3AC] flex items-center justify-center shrink-0">
            <Sparkles className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs sm:text-sm font-bold text-gray-900">Total Assessment Questions: {totalQuestions}</p>
            <p className="text-[11px] sm:text-xs text-gray-500 font-medium">
              Every candidate given this template gets the same questions, so their scores can be compared.
            </p>
          </div>
        </div>
      </Card>
    </form>
  );
}

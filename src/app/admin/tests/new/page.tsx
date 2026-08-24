'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Textarea } from '@/components/ui/Textarea';
import { Card } from '@/components/ui/Card';
import { ArrowLeft, Save, Sparkles } from 'lucide-react';

export default function NewTestTemplatePage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [name, setName] = useState('Data Analyst Skill Assessment');
  const [description, setDescription] = useState('Evaluation of MySQL, Excel, and Power BI proficiency.');
  const [timeLimitMinutes, setTimeLimitMinutes] = useState(60);

  const [mysqlTheoryCount, setMysqlTheoryCount] = useState(6);
  const [mysqlPracticalCount, setMysqlPracticalCount] = useState(6);
  const [excelFormulaCount, setExcelFormulaCount] = useState(6);
  const [powerbiCount, setPowerbiCount] = useState(6);

  const totalQuestions =
    Number(mysqlTheoryCount) +
    Number(mysqlPracticalCount) +
    Number(excelFormulaCount) +
    Number(powerbiCount);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const res = await fetch('/api/tests', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name,
          description,
          timeLimitMinutes,
          mysqlTheoryCount,
          mysqlPracticalCount,
          excelFormulaCount,
          powerbiCount,
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Failed to create test template');
      }

      router.push('/admin/tests');
      router.refresh();
    } catch (err: any) {
      setError(err.message || 'Error creating test template');
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6 max-w-3xl">
      <div className="flex items-center justify-between">
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={() => router.back()}
          icon={<ArrowLeft className="w-4 h-4" />}
        >
          Back to Templates
        </Button>
        <Button type="submit" isLoading={loading} icon={<Save className="w-4 h-4" />}>
          Generate Test Template
        </Button>
      </div>

      <div>
        <h1 className="text-xl font-bold text-gray-900">Create Test Template</h1>
        <p className="text-xs text-gray-500 mt-1">
          Configure section question counts and time limit to build a repeatable assessment template.
        </p>
      </div>

      {error && (
        <div className="p-3 bg-red-50 border border-red-200 text-red-700 text-xs rounded-md">
          {error}
        </div>
      )}

      <Card title="General Template Details">
        <div className="space-y-4">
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

          <Input
            label="Total Time Limit (Minutes)"
            type="number"
            min={10}
            max={180}
            value={timeLimitMinutes}
            onChange={(e) => setTimeLimitMinutes(Number(e.target.value))}
            required
          />
        </div>
      </Card>

      <Card title="Section Question Distribution">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Input
            label="1. MySQL Theory Questions Count"
            type="number"
            min={0}
            max={20}
            value={mysqlTheoryCount}
            onChange={(e) => setMysqlTheoryCount(Number(e.target.value))}
            helperText="MCQ and short theory questions"
          />

          <Input
            label="2. MySQL Practical Questions Count"
            type="number"
            min={0}
            max={20}
            value={mysqlPracticalCount}
            onChange={(e) => setMysqlPracticalCount(Number(e.target.value))}
            helperText="SQL query writing with sandbox execution"
          />

          <Input
            label="3. Excel Formula Questions Count"
            type="number"
            min={0}
            max={20}
            value={excelFormulaCount}
            onChange={(e) => setExcelFormulaCount(Number(e.target.value))}
            helperText="Spreadsheet grid & formula validation"
          />

          <Input
            label="4. Power BI / Looker Questions Count"
            type="number"
            min={0}
            max={20}
            value={powerbiCount}
            onChange={(e) => setPowerbiCount(Number(e.target.value))}
            helperText="DAX, modeling, and concept MCQs"
          />
        </div>

        <div className="mt-6 p-4 bg-[#E6FAF8] border border-[#18E6D2]/40 rounded-md flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-[#0F9688]" />
            <div>
              <p className="text-xs font-bold text-gray-900">Total Assessment Questions: {totalQuestions}</p>
              <p className="text-[11px] text-gray-600">
                Questions will be auto-populated from the active question bank according to section order.
              </p>
            </div>
          </div>
        </div>
      </Card>
    </form>
  );
};

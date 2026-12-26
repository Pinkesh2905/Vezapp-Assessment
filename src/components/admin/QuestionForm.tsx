'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Button, buttonClass } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Textarea } from '@/components/ui/Textarea';
import { ErrorNote, PageHeader } from '@/components/ui/States';
import { ExpectedResultEditor } from './ExpectedResultEditor';
import { SampleGridEditor } from './SampleGridEditor';
import { FormulaPatternList } from './FormulaPatternList';
import { CATEGORIES } from '@/config/categories';
import { ArrowLeft, Plus, Trash2 } from 'lucide-react';
import { adminFetch } from '@/lib/admin-fetch';

interface QuestionFormProps {
  initialData?: any;
  isEdit?: boolean;
}

export const QuestionForm: React.FC<QuestionFormProps> = ({
  initialData,
  isEdit = false,
}) => {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [category, setCategory] = useState(initialData?.category || 'mysql_theory');
  const [questionType, setQuestionType] = useState(
    initialData?.questionType || (initialData?.category === 'mysql_practical' ? 'sql_query' : initialData?.category === 'excel_formula' ? 'formula' : 'mcq')
  );
  const [difficulty, setDifficulty] = useState(initialData?.difficulty || 'easy');
  const [questionText, setQuestionText] = useState(initialData?.questionText || '');
  const [explanation, setExplanation] = useState(initialData?.explanation || '');
  const [correctAnswer, setCorrectAnswer] = useState(initialData?.correctAnswer || '');
  const [schemaReference, setSchemaReference] = useState(
    initialData?.schemaReference || 'employees(emp_id, emp_name, department, salary, join_date)'
  );
  const [expectedResultSet, setExpectedResultSet] = useState(initialData?.expectedResultSet || '');
  const [expectedStatementType, setExpectedStatementType] = useState(initialData?.expectedStatementType || 'select');
  const [verificationQuery, setVerificationQuery] = useState(initialData?.verificationQuery || '');
  const [expectedSchema, setExpectedSchema] = useState(initialData?.expectedSchema || '');
  const [sampleGridData, setSampleGridData] = useState(initialData?.sampleGridData || '');
  const [acceptableFormulas, setAcceptableFormulas] = useState(initialData?.acceptableFormulas || '');
  const [orderSensitive, setOrderSensitive] = useState(initialData?.orderSensitive || false);

  // MCQ Options
  const [options, setOptions] = useState<string[]>(() => {
    if (initialData?.options) {
      try {
        const parsed = JSON.parse(initialData.options);
        if (Array.isArray(parsed)) return parsed;
      } catch {
        // ignore
      }
    }
    return ['Option 1', 'Option 2', 'Option 3', 'Option 4'];
  });

  const handleCategoryChange = (newCat: string) => {
    setCategory(newCat);
    if (newCat === 'mysql_practical') setQuestionType('sql_query');
    else if (newCat === 'excel_formula') setQuestionType('formula');
    else setQuestionType('mcq');
  };

  const handleAddOption = () => {
    setOptions([...options, `Option ${options.length + 1}`]);
  };

  const handleRemoveOption = (index: number) => {
    if (options.length <= 2) return;
    if (options[index] === correctAnswer) setCorrectAnswer('');
    setOptions(options.filter((_, i) => i !== index));
  };

  const handleOptionChange = (index: number, val: string) => {
    const copy = [...options];
    // Keep the correct answer in step when its text is edited
    if (copy[index] === correctAnswer) setCorrectAnswer(val);
    copy[index] = val;
    setOptions(copy);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const payload = {
      category,
      questionType,
      difficulty,
      questionText,
      explanation,
      options: questionType === 'mcq' ? options : null,
      correctAnswer: questionType === 'mcq' || questionType === 'short_answer' ? correctAnswer : null,
      schemaReference: category === 'mysql_practical' ? schemaReference : null,
      expectedStatementType: category === 'mysql_practical' ? expectedStatementType : 'select',
      verificationQuery: category === 'mysql_practical' && ['insert', 'update', 'delete'].includes(expectedStatementType) ? verificationQuery : null,
      expectedSchema: category === 'mysql_practical' && ['create', 'alter'].includes(expectedStatementType) ? expectedSchema : null,
      expectedResultSet: category === 'mysql_practical' ? expectedResultSet : null,
      orderSensitive: category === 'mysql_practical' ? orderSensitive : false,
      sampleGridData: category === 'excel_formula' ? sampleGridData : null,
      acceptableFormulas: category === 'excel_formula' ? acceptableFormulas : null,
    };

    try {
      const url = isEdit ? `/api/questions/${initialData.id}` : '/api/questions';
      const method = isEdit ? 'PUT' : 'POST';

      const res = await adminFetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.error || 'Failed to save question');
      }

      router.push('/admin/questions');
      router.refresh();
    } catch (err: any) {
      setError(err.message || 'An error occurred');
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="mx-auto max-w-4xl">
      <Link href="/admin/questions" className={buttonClass('ghost', 'sm', '-ml-3 mb-2')}><ArrowLeft className="h-4 w-4" aria-hidden="true" /> Questions</Link>
      <PageHeader title={isEdit ? 'Edit question' : 'New question'} />

      <div className="panel mb-5 grid gap-5 p-4 sm:p-6 md:grid-cols-3">
        <Select
          label="Section"
          value={category}
          onChange={(e) => handleCategoryChange(e.target.value)}
          options={CATEGORIES.map((c) => ({ label: c.label, value: c.id }))}
        />

        <Select
          label="Type"
          value={questionType}
          onChange={(e) => setQuestionType(e.target.value)}
          options={
            category === 'mysql_practical'
              ? [{ label: 'SQL query', value: 'sql_query' }]
              : category === 'excel_formula'
              ? [{ label: 'Formula', value: 'formula' }]
              : [
                  { label: 'Choice (marked automatically)', value: 'mcq' },
                  { label: 'Written (you give the mark)', value: 'short_answer' },
                ]
          }
        />

        <Select
          label="Difficulty"
          value={difficulty}
          onChange={(e) => setDifficulty(e.target.value)}
          options={[
            { label: 'Easy', value: 'easy' },
            { label: 'Medium', value: 'medium' },
            { label: 'Hard', value: 'hard' },
          ]}
        />
      </div>

      <div className="panel space-y-5 p-4 sm:p-6">
        <Textarea
          label="Question"
          value={questionText}
          onChange={(e) => setQuestionText(e.target.value)}
                    rows={4}
          required
        />

        {/* MCQ Specific Fields */}
        {questionType === 'mcq' && (
          <div className="space-y-4 pt-2">
            <div className="flex items-center justify-between">
              <p className="text-sm font-medium text-gray-800">Options. Mark the correct one.</p>
              <Button type="button" variant="outline" size="sm" onClick={handleAddOption} icon={<Plus className="w-3.5 h-3.5" />}>
                Add option
              </Button>
            </div>
            <div className="space-y-2.5">
              {options.map((opt, idx) => (
                <div key={idx} className="flex items-center gap-3">
                  <input
                    type="radio"
                    name="correctOptionRadio"
                    checked={correctAnswer === opt}
                    onChange={() => setCorrectAnswer(opt)}
                    className="h-5 w-5 shrink-0"
                    aria-label={`Option ${idx + 1} is correct`}
                  />
                  <div className="flex-1">
                    <Input
                      value={opt}
                      onChange={(e) => handleOptionChange(idx, e.target.value)}
                      placeholder={`Option ${idx + 1}`}
                    />
                  </div>
                  {options.length > 2 && (
                    <button
                      type="button"
                      aria-label={`Remove option ${idx + 1}`}
                      onClick={() => handleRemoveOption(idx)}
                      className="flex h-11 w-11 shrink-0 items-center justify-center rounded-md text-gray-500 hover:bg-wrong-tint hover:text-wrong active:bg-gray-200"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Short Answer Fields */}
        {questionType === 'short_answer' && (
          <Textarea
            label="What a good answer says"
            value={correctAnswer}
            onChange={(e) => setCorrectAnswer(e.target.value)}
            helperText="Shown to you when you grade this question. Candidates never see it."
            rows={3}
          />
        )}

        {/* MySQL Practical Fields */}
        {category === 'mysql_practical' && (
          <div className="space-y-5 pt-2">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <Select
                label="Kind of query"
                value={expectedStatementType}
                onChange={(e) => setExpectedStatementType(e.target.value)}
                options={[
                  { label: 'SELECT', value: 'select' },
                  { label: 'INSERT', value: 'insert' },
                  { label: 'UPDATE', value: 'update' },
                  { label: 'DELETE', value: 'delete' },
                  { label: 'CREATE TABLE', value: 'create' },
                  { label: 'ALTER TABLE', value: 'alter' },
                ]}
              />

              <Textarea
                label="Tables shown to the candidate"
                value={schemaReference}
                onChange={(e) => setSchemaReference(e.target.value)}
                placeholder="employees(emp_id, emp_name, department, salary, join_date)"
                rows={2}
              />
            </div>

            {/* DML Verification Query */}
            {['insert', 'update', 'delete'].includes(expectedStatementType) && (
              <div className="space-y-3">
                <Input
                  label="Check query"
                  helperText="Runs after the candidate's query. Its result is compared with the expected result below."
                  value={verificationQuery}
                  onChange={(e) => setVerificationQuery(e.target.value)}
                  placeholder="e.g. SELECT * FROM employees WHERE department = 'Marketing';"
                  className="font-mono"
                />
              </div>
            )}

            {/* Expected Result Set for SELECT & DML Verification */}
            {['select', 'insert', 'update', 'delete'].includes(expectedStatementType) && (
              <>
                <ExpectedResultEditor value={expectedResultSet} onChange={setExpectedResultSet} />

                {expectedStatementType === 'select' && (
                  <div className="flex min-h-11 items-center gap-2.5">
                    <input
                      type="checkbox"
                      id="orderSensitive"
                      checked={orderSensitive}
                      onChange={(e) => setOrderSensitive(e.target.checked)}
                      className="h-5 w-5 shrink-0"
                    />
                    <label htmlFor="orderSensitive" className="text-sm text-gray-800">
                      Rows must be in this order (the question asks for sorting)
                    </label>
                  </div>
                )}
              </>
            )}

            {/* DDL Schema Specification */}
            {['create', 'alter'].includes(expectedStatementType) && (
              <div className="space-y-3">
                <Textarea
                  label="Expected columns"
                  helperText="A JSON list of columns. Leave it empty to accept any query that runs."
                  value={expectedSchema}
                  onChange={(e) => setExpectedSchema(e.target.value)}
                  placeholder='[{"name":"id","type":"INTEGER"},{"name":"title","type":"TEXT"}]'
                  rows={3}
                  className="font-mono"
                />
              </div>
            )}
          </div>
        )}

        {/* Excel Formula Fields */}
        {category === 'excel_formula' && (
          <div className="space-y-5 pt-2">
            <SampleGridEditor value={sampleGridData} onChange={setSampleGridData} />
            <FormulaPatternList value={acceptableFormulas} onChange={setAcceptableFormulas} />
          </div>
        )}

        <Textarea
          label="Explanation (optional)"
          value={explanation}
          onChange={(e) => setExplanation(e.target.value)}
          helperText="Shown to you in the candidate's report"
          rows={2}
        />
      </div>

      {error && <ErrorNote className="mt-5">{error}</ErrorNote>}
      <Button type="submit" isLoading={loading} className="mt-5 max-sm:w-full">{isEdit ? 'Save changes' : 'Add question'}</Button>
    </form>
  );
};

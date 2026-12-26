'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Textarea } from '@/components/ui/Textarea';
import { ExpectedResultEditor } from './ExpectedResultEditor';
import { SampleGridEditor } from './SampleGridEditor';
import { FormulaPatternList } from './FormulaPatternList';
import { CATEGORIES } from '@/config/categories';
import { Plus, Trash2, ArrowLeft, Save } from 'lucide-react';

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

      const res = await fetch(url, {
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
    <form onSubmit={handleSubmit} className="space-y-6 max-w-4xl mx-auto">
      <div className="flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-3">
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={() => router.back()}
          className="w-full sm:w-auto justify-start"
          icon={<ArrowLeft className="w-4 h-4" />}
        >
          Back to Question Bank
        </Button>
        <Button
          type="submit"
          isLoading={loading}
          className="w-full sm:w-auto justify-center"
          icon={<Save className="w-4 h-4" />}
        >
          {isEdit ? 'Update Question' : 'Create Question'}
        </Button>
      </div>

      {error && (
        <div className="p-4 bg-rose-50 border border-rose-200 text-rose-700 text-xs rounded-2xl font-semibold flex items-center gap-2">
          <span>⚠️</span>
          <span>{error}</span>
        </div>
      )}

      {/* Primary Classification Card */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-5 bg-white p-4 sm:p-6 rounded-2xl sm:rounded-3xl border border-gray-100/90 shadow-[0_2px_16px_rgba(0,0,0,0.02)]">
        <Select
          label="Category"
          value={category}
          onChange={(e) => handleCategoryChange(e.target.value)}
          options={CATEGORIES.map((c) => ({ label: c.label, value: c.id }))}
        />

        <Select
          label="Question Type"
          value={questionType}
          onChange={(e) => setQuestionType(e.target.value)}
          options={
            category === 'mysql_practical'
              ? [{ label: 'SQL Query Writing', value: 'sql_query' }]
              : category === 'excel_formula'
              ? [{ label: 'Formula Writing', value: 'formula' }]
              : [
                  { label: 'Multiple Choice (MCQ)', value: 'mcq' },
                  { label: 'Short Text Answer (Manual Grade)', value: 'short_answer' },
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

      {/* Main Details Card */}
      <div className="bg-white p-6 sm:p-7 rounded-3xl border border-gray-100/90 shadow-[0_2px_16px_rgba(0,0,0,0.02)] space-y-5">
        <Textarea
          label="Question Prompt / Problem Description"
          value={questionText}
          onChange={(e) => setQuestionText(e.target.value)}
          placeholder="Enter the full question text or instructions for the candidate..."
          rows={4}
          required
        />

        {/* MCQ Specific Fields */}
        {questionType === 'mcq' && (
          <div className="space-y-4 pt-2">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-gray-800">Options (MCQ)</label>
              <Button type="button" variant="outline" size="sm" onClick={handleAddOption} icon={<Plus className="w-3.5 h-3.5" />}>
                Add Option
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
                    className="h-4 w-4 text-[#12C9C0] focus:ring-[#12C9C0] cursor-pointer"
                    title="Mark as correct answer"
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
                      className="w-8 h-8 rounded-xl hover:bg-rose-50 text-gray-400 hover:text-rose-600 flex items-center justify-center transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              ))}
            </div>
            <p className="text-xs text-gray-400 font-medium">
              Select the radio button next to the option that represents the correct answer.
            </p>
          </div>
        )}

        {/* Short Answer Fields */}
        {questionType === 'short_answer' && (
          <Textarea
            label="Sample Ideal / Reference Answer (for HR Manual Grading)"
            value={correctAnswer}
            onChange={(e) => setCorrectAnswer(e.target.value)}
            placeholder="Enter key concepts or sample answer the interviewer will use when evaluating candidate responses..."
            rows={3}
          />
        )}

        {/* MySQL Practical Fields */}
        {category === 'mysql_practical' && (
          <div className="space-y-5 pt-2">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <Select
                label="Expected SQL Statement Type"
                value={expectedStatementType}
                onChange={(e) => setExpectedStatementType(e.target.value)}
                options={[
                  { label: 'SELECT (Query & Return Data)', value: 'select' },
                  { label: 'INSERT (Insert Row & Verify)', value: 'insert' },
                  { label: 'UPDATE (Update Rows & Verify)', value: 'update' },
                  { label: 'DELETE (Delete Rows & Verify)', value: 'delete' },
                  { label: 'CREATE TABLE (DDL Schema Definition)', value: 'create' },
                  { label: 'ALTER TABLE (Modify Table Structure)', value: 'alter' },
                ]}
              />

              <Textarea
                label="Schema Reference (Tables & Columns shown to candidate)"
                value={schemaReference}
                onChange={(e) => setSchemaReference(e.target.value)}
                placeholder="employees(emp_id, emp_name, department, salary, join_date)"
                rows={2}
              />
            </div>

            {/* DML Verification Query */}
            {['insert', 'update', 'delete'].includes(expectedStatementType) && (
              <div className="bg-amber-50/70 border border-amber-200 p-5 rounded-2xl space-y-3">
                <label className="block text-xs font-bold text-amber-900">
                  Verification SELECT Query (Executed against candidate&apos;s modified clone to verify DML changes)
                </label>
                <Input
                  value={verificationQuery}
                  onChange={(e) => setVerificationQuery(e.target.value)}
                  placeholder="e.g. SELECT * FROM employees WHERE department = 'Marketing';"
                  className="font-mono text-xs"
                />
                <p className="text-xs text-amber-800">
                  The system will run the candidate&apos;s INSERT/UPDATE/DELETE query, then execute this verification query to confirm the expected rows and values.
                </p>
              </div>
            )}

            {/* Expected Result Set for SELECT & DML Verification */}
            {['select', 'insert', 'update', 'delete'].includes(expectedStatementType) && (
              <>
                <ExpectedResultEditor value={expectedResultSet} onChange={setExpectedResultSet} />

                {expectedStatementType === 'select' && (
                  <div className="flex items-center gap-2.5 pt-1">
                    <input
                      type="checkbox"
                      id="orderSensitive"
                      checked={orderSensitive}
                      onChange={(e) => setOrderSensitive(e.target.checked)}
                      className="h-4 w-4 text-[#12C9C0] rounded border-gray-300 focus:ring-[#12C9C0] cursor-pointer"
                    />
                    <label htmlFor="orderSensitive" className="text-xs font-bold text-gray-700 cursor-pointer">
                      Order-sensitive row comparison (Check if question explicitly asks for ORDER BY)
                    </label>
                  </div>
                )}
              </>
            )}

            {/* DDL Schema Specification */}
            {['create', 'alter'].includes(expectedStatementType) && (
              <div className="space-y-2.5 bg-gray-50 p-5 rounded-2xl border border-gray-200">
                <label className="text-xs font-bold text-gray-700">
                  Expected Schema Definition (Column Names &amp; Types to verify via PRAGMA)
                </label>
                <Textarea
                  value={expectedSchema}
                  onChange={(e) => setExpectedSchema(e.target.value)}
                  placeholder='[{"name":"id","type":"INTEGER"},{"name":"title","type":"TEXT"}]'
                  rows={3}
                  className="font-mono text-xs"
                />
                <p className="text-xs text-gray-400">
                  Enter JSON array of column definitions or leave blank for basic execution verification.
                </p>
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
          label="Explanation / Grading Guidance (Optional - shown in candidate detailed report)"
          value={explanation}
          onChange={(e) => setExplanation(e.target.value)}
          placeholder="Detailed explanation of the solution..."
          rows={2}
        />
      </div>
    </form>
  );
};

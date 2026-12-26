'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { Button, buttonClass } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { Select } from '@/components/ui/Select';
import { Empty, ErrorNote, Loading, PageHeader } from '@/components/ui/States';
import { CATEGORIES, getCategory } from '@/config/categories';
import { adminFetch } from '@/lib/admin-fetch';

const TYPES: Record<string, string> = { mcq: 'Choice', short_answer: 'Written', sql_query: 'SQL query', formula: 'Formula' };
const PAGE = 40;

export default function QuestionsPage() {
  const [questions, setQuestions] = useState<any[] | null>(null);
  const [error, setError] = useState('');
  const [category, setCategory] = useState('all');
  const [level, setLevel] = useState('all');
  const [search, setSearch] = useState('');
  const [limit, setLimit] = useState(PAGE);
  const [deleting, setDeleting] = useState<any>(null);
  const [busy, setBusy] = useState(false);
  const [deleteError, setDeleteError] = useState('');

  const load = useCallback(async () => {
    try {
      const data = await adminFetch('/api/questions').then((r) => r.json());
      if (!data.success) throw new Error();
      setError('');
      setQuestions(data.questions);
    } catch {
      setError('Could not load the questions. Check your internet and try again.');
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- first load from the server
    load();
  }, [load]);

  const remove = async () => {
    setBusy(true);
    setDeleteError('');
    try {
      const data = await adminFetch(`/api/questions/${deleting.id}`, { method: 'DELETE' }).then((r) => r.json());
      if (!data.success) {
        setDeleteError(data.error || 'This question was not deleted.');
        return;
      }
      setQuestions((prev) => prev?.filter((q) => q.id !== deleting.id) ?? null);
      setDeleting(null);
    } catch {
      setDeleteError('Not deleted. Check your internet and try again.');
    } finally {
      setBusy(false);
    }
  };

  const term = search.trim().toLowerCase();
  const found = (questions ?? []).filter(
    (q) => (category === 'all' || q.category === category) && (level === 'all' || q.difficulty === level) && (!term || q.questionText.toLowerCase().includes(term))
  );
  const pick = (set: (v: string) => void) => (e: { target: { value: string } }) => {
    set(e.target.value);
    setLimit(PAGE);
  };
  const countIn = (id: string) => (questions ?? []).filter((q) => q.category === id).length;
  const add = <Link href="/admin/questions/new" className={buttonClass()}><Plus className="h-4 w-4" aria-hidden="true" /> New question</Link>;

  return (
    <div className="mx-auto max-w-[1000px]">
      <PageHeader title="Questions" note={questions ? `${questions.length} questions in the bank` : undefined} action={add} />

      <div className="mb-5 grid gap-3 sm:grid-cols-[1.4fr_1fr_150px]">
        <Input type="search" aria-label="Search question text" placeholder="Search question text" value={search} onChange={pick(setSearch)} />
        <Select aria-label="Section" value={category} onChange={pick(setCategory)} options={[{ value: 'all', label: 'All sections' }, ...CATEGORIES.map((c) => ({ value: c.id, label: questions ? `${c.label} (${countIn(c.id)})` : c.label }))]} />
        <Select aria-label="Level" value={level} onChange={pick(setLevel)} options={[{ value: 'all', label: 'All levels' }, { value: 'easy', label: 'Easy' }, { value: 'medium', label: 'Medium' }, { value: 'hard', label: 'Hard' }]} />
      </div>

      {error && <div className="mb-6 flex flex-wrap items-center gap-3"><ErrorNote>{error}</ErrorNote><Button variant="outline" onClick={load}>Try again</Button></div>}
      {!questions && !error && <Loading label="Loading questions" rows={8} />}
      {questions && found.length === 0 && <Empty title={questions.length ? 'No question matches' : 'No questions yet'} action={questions.length ? undefined : add}>{questions.length ? 'Change the search or the filters.' : 'Add the first one.'}</Empty>}

      {found.length > 0 && (
        <>
          <ul className="panel divide-y divide-gray-200">
            {found.slice(0, limit).map((q) => (
              <li key={q.id} className="flex items-start gap-3 py-2.5 pl-4 pr-2">
                <div className="min-w-0 flex-1 py-1">
                  <p className="line-clamp-2 text-[15px] leading-relaxed text-gray-950 break-words">{q.questionText.replace(/`/g, '')}</p>
                  <p className="mt-0.5 text-sm text-gray-500">{getCategory(q.category).label}, {q.difficulty}, {(TYPES[q.questionType] ?? q.questionType).toLowerCase().replace('sql', 'SQL')}</p>
                </div>
                <div className="flex shrink-0">
                  <Link href={`/admin/questions/${q.id}`} aria-label="Edit question" title="Edit" className="flex h-11 w-11 items-center justify-center rounded-md text-gray-600 hover:bg-gray-100 hover:text-gray-950 active:bg-gray-200"><Pencil className="h-4 w-4" /></Link>
                  <button type="button" onClick={() => { setDeleteError(''); setDeleting(q); }} aria-label="Delete question" title="Delete" className="flex h-11 w-11 items-center justify-center rounded-md text-gray-500 hover:bg-wrong-tint hover:text-wrong active:bg-gray-200"><Trash2 className="h-4 w-4" /></button>
                </div>
              </li>
            ))}
          </ul>
          <div className="mt-4 flex flex-wrap items-center gap-4 text-sm text-gray-600">
            Showing {Math.min(limit, found.length)} of {found.length}
            {limit < found.length && <Button variant="outline" size="sm" onClick={() => setLimit(limit + PAGE)}>Show more</Button>}
          </div>
        </>
      )}

      <Modal
        isOpen={Boolean(deleting)}
        onClose={() => setDeleting(null)}
        title="Delete question?"
        footer={<><Button variant="outline" onClick={() => setDeleting(null)}>Keep</Button><Button variant="danger" onClick={remove} isLoading={busy}>Delete</Button></>}
      >
        <p className="line-clamp-4 text-[15px] leading-relaxed text-gray-800">{deleting?.questionText}</p>
        <p className="mt-3 text-sm text-gray-600">This cannot be undone.</p>
        {deleteError && <ErrorNote className="mt-3">{deleteError}</ErrorNote>}
      </Modal>
    </div>
  );
}

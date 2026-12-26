'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Badge } from '@/components/ui/Badge';
import { Table } from '@/components/ui/Table';
import { CATEGORIES, getCategory } from '@/config/categories';
import { Plus, Search, Edit2, Trash2 } from 'lucide-react';

const FILTERS = [{ id: 'all', label: 'All Categories' }, ...CATEGORIES];

export default function QuestionsPage() {
  const [questions, setQuestions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');

  const fetchQuestions = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (selectedCategory !== 'all') params.append('category', selectedCategory);
      if (searchTerm) params.append('search', searchTerm);

      const res = await fetch(`/api/questions?${params.toString()}`);
      const data = await res.json();
      if (data.success) {
        setQuestions(data.questions);
      }
    } catch (err) {
      console.error('Failed to fetch questions:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchQuestions();
  }, [selectedCategory]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    fetchQuestions();
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this question?')) return;
    try {
      const res = await fetch(`/api/questions/${id}`, { method: 'DELETE' });
      const data = await res.json();
      if (data.success) {
        setQuestions(questions.filter((q) => q.id !== id));
      } else {
        alert(data.error || 'Could not delete this question');
      }
    } catch (err) {
      console.error('Delete failed:', err);
    }
  };

  const getCategoryBadge = (cat: string) => <Badge variant={getCategory(cat).badge}>{getCategory(cat).label}</Badge>;

  const getDifficultyBadge = (diff: string) => {
    switch (diff) {
      case 'easy':
        return <Badge variant="green" size="sm">Easy</Badge>;
      case 'medium':
        return <Badge variant="amber" size="sm">Medium</Badge>;
      case 'hard':
        return <Badge variant="red" size="sm">Hard</Badge>;
      default:
        return <Badge variant="gray" size="sm">{diff}</Badge>;
    }
  };

  return (
    <div className="space-y-8 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-gray-950 tracking-tight">
            Question Bank Manager
          </h1>
          <p className="text-xs sm:text-sm text-gray-500 font-normal mt-1">
            Create, view, and organize candidate assessment questions across all skill areas.
          </p>
        </div>
        <Link href="/admin/questions/new">
          <Button icon={<Plus className="w-4 h-4" />}>Add Question</Button>
        </Link>
      </div>

      {/* Filter and Search Bar Card */}
      <div className="bg-white rounded-3xl border border-gray-100/90 shadow-[0_2px_16px_rgba(0,0,0,0.02)] p-4 sm:p-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          {/* Category Filter Pills */}
          <div className="flex flex-wrap gap-1.5">
            {FILTERS.map((cat) => (
              <button
                key={cat.id}
                onClick={() => setSelectedCategory(cat.id)}
                className={`px-3.5 py-2 text-xs font-bold rounded-xl sm:rounded-2xl transition-all cursor-pointer ${
                  selectedCategory === cat.id
                    ? 'bg-gradient-to-r from-[#12c5bb] to-[#10b8b2] text-white shadow-[0_4px_14px_rgba(18,197,187,0.25)]'
                    : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>

          {/* Search Form */}
          <form onSubmit={handleSearchSubmit} className="flex gap-2 w-full lg:w-72">
            <Input
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search question text..."
              className="text-xs !min-h-[40px]"
            />
            <Button type="submit" variant="secondary" size="sm" icon={<Search className="w-3.5 h-3.5" />}>
              Search
            </Button>
          </form>
        </div>
      </div>

      {/* Content: Mobile Stacked Cards (<md) vs Desktop Table (>=md) */}
      {loading ? (
        <div className="p-16 text-center text-sm text-gray-400 bg-white rounded-3xl border border-gray-100/90 shadow-[0_4px_24px_rgba(0,0,0,0.02)]">
          <div className="animate-spin w-6 h-6 border-2 border-[#12C9C0] border-t-transparent rounded-full mx-auto mb-3" />
          Loading questions...
        </div>
      ) : questions.length === 0 ? (
        <div className="p-12 text-center text-sm text-gray-400 bg-white rounded-3xl border border-gray-100/90 shadow-[0_4px_24px_rgba(0,0,0,0.02)]">
          No questions found. Add your first question to build the bank.
        </div>
      ) : (
        <>
          {/* Mobile Stacked Cards View (<md) */}
          <div className="space-y-3.5 block md:hidden">
            {questions.map((q) => (
              <div
                key={q.id}
                className="bg-white rounded-2xl border border-gray-100/90 shadow-[0_2px_14px_rgba(0,0,0,0.03)] p-4 space-y-3"
              >
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <div className="flex items-center gap-2">
                    {getCategoryBadge(q.category)}
                    {getDifficultyBadge(q.difficulty)}
                  </div>
                  <span className="text-[11px] text-gray-500 font-medium capitalize bg-gray-50 px-2 py-0.5 rounded-md border border-gray-100">
                    {q.questionType.replace('_', ' ')}
                  </span>
                </div>

                <p className="text-xs sm:text-sm font-semibold text-gray-900 leading-relaxed">
                  {q.questionText}
                </p>

                <div className="pt-2 border-t border-gray-50 flex items-center justify-end gap-2">
                  <Link href={`/admin/questions/${q.id}`} className="flex-1">
                    <button className="w-full min-h-[44px] rounded-xl bg-gray-50 hover:bg-gray-100 text-gray-700 font-bold text-xs flex items-center justify-center gap-1.5 transition-colors shadow-2xs border border-gray-200/80">
                      <Edit2 className="w-3.5 h-3.5" />
                      <span>Edit Question</span>
                    </button>
                  </Link>

                  <button
                    onClick={() => handleDelete(q.id)}
                    className="w-11 h-11 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-600 flex items-center justify-center transition-colors cursor-pointer shrink-0 border border-rose-100"
                    title="Delete question"
                    aria-label="Delete question"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          {/* Desktop Table View (>=md) */}
          <div className="hidden md:block">
            <Table
              headers={['Question', 'Category', 'Type', 'Difficulty', 'Actions']}
              emptyText="No questions found. Add your first question to build the bank."
            >
              {questions.map((q) => (
                <tr key={q.id} className="hover:bg-[#F8FBFC] transition-colors">
                  <td className="px-5 py-4 max-w-md">
                    <p className="text-xs sm:text-sm font-semibold text-gray-900 line-clamp-2 leading-relaxed">
                      {q.questionText}
                    </p>
                  </td>
                  <td className="px-5 py-4 whitespace-nowrap">{getCategoryBadge(q.category)}</td>
                  <td className="px-5 py-4 whitespace-nowrap text-xs text-gray-600 capitalize font-medium">
                    {q.questionType.replace('_', ' ')}
                  </td>
                  <td className="px-5 py-4 whitespace-nowrap">{getDifficultyBadge(q.difficulty)}</td>
                  <td className="px-5 py-4 whitespace-nowrap">
                    <div className="flex items-center gap-1.5">
                      <Link href={`/admin/questions/${q.id}`}>
                        <button className="w-8 h-8 rounded-xl hover:bg-gray-100 text-gray-500 hover:text-gray-800 flex items-center justify-center transition-colors shadow-2xs">
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                      </Link>
                      <button
                        onClick={() => handleDelete(q.id)}
                        className="w-8 h-8 rounded-xl hover:bg-rose-50 text-gray-400 hover:text-rose-600 flex items-center justify-center transition-colors cursor-pointer"
                        title="Delete question"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </Table>
          </div>
        </>
      )}
    </div>
  );
}

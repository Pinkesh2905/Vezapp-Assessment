'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Badge } from '@/components/ui/Badge';
import { Table } from '@/components/ui/Table';
import { Plus, Search, Edit2, Trash2 } from 'lucide-react';

const CATEGORIES = [
  { id: 'all', label: 'All Categories' },
  { id: 'mysql_theory', label: 'MySQL Theory' },
  { id: 'mysql_practical', label: 'MySQL Practical' },
  { id: 'excel_formula', label: 'Excel Formula' },
  { id: 'powerbi_looker', label: 'Power BI / Looker' },
];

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
      if (res.ok) {
        setQuestions(questions.filter((q) => q.id !== id));
      }
    } catch (err) {
      console.error('Delete failed:', err);
    }
  };

  const getCategoryBadge = (cat: string) => {
    switch (cat) {
      case 'mysql_theory':
        return <Badge variant="blue">MySQL Theory</Badge>;
      case 'mysql_practical':
        return <Badge variant="teal">MySQL Practical</Badge>;
      case 'excel_formula':
        return <Badge variant="amber">Excel Formula</Badge>;
      case 'powerbi_looker':
        return <Badge variant="purple">Power BI / Looker</Badge>;
      default:
        return <Badge variant="gray">{cat}</Badge>;
    }
  };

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
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-gray-900">Question Bank Manager</h1>
          <p className="text-xs text-gray-500 mt-1">
            Create, view, and organize candidate assessment questions across all 4 skill domains.
          </p>
        </div>
        <Link href="/admin/questions/new">
          <Button icon={<Plus className="w-4 h-4" />}>Add Question</Button>
        </Link>
      </div>

      <Card className="!p-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex flex-wrap gap-1 border-b md:border-b-0 pb-2 md:pb-0 border-gray-100">
            {CATEGORIES.map((cat) => (
              <button
                key={cat.id}
                onClick={() => setSelectedCategory(cat.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${
                  selectedCategory === cat.id
                    ? 'bg-[#18E6D2] text-gray-900 font-semibold'
                    : 'text-gray-600 hover:bg-gray-100'
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>

          <form onSubmit={handleSearchSubmit} className="flex gap-2 w-full md:w-64">
            <Input
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search question text..."
              className="text-xs"
            />
            <Button type="submit" variant="secondary" size="sm" icon={<Search className="w-3.5 h-3.5" />}>
              Search
            </Button>
          </form>
        </div>
      </Card>

      {loading ? (
        <div className="p-12 text-center text-sm text-gray-500 bg-white rounded-lg border border-gray-200">
          Loading questions...
        </div>
      ) : (
        <Table
          headers={['Question', 'Category', 'Type', 'Difficulty', 'Actions']}
          emptyText="No questions found. Add your first question to build the bank."
        >
          {questions.map((q) => (
            <tr key={q.id} className="hover:bg-gray-50/60 transition-colors">
              <td className="px-4 py-3 max-w-md">
                <p className="text-xs font-medium text-gray-900 line-clamp-2">{q.questionText}</p>
              </td>
              <td className="px-4 py-3 whitespace-nowrap">{getCategoryBadge(q.category)}</td>
              <td className="px-4 py-3 whitespace-nowrap text-xs text-gray-600 capitalize">
                {q.questionType.replace('_', ' ')}
              </td>
              <td className="px-4 py-3 whitespace-nowrap">{getDifficultyBadge(q.difficulty)}</td>
              <td className="px-4 py-3 whitespace-nowrap">
                <div className="flex items-center gap-2">
                  <Link href={`/admin/questions/${q.id}`}>
                    <button className="text-gray-500 hover:text-gray-800 p-1 rounded-md hover:bg-gray-100 transition-colors">
                      <Edit2 className="w-4 h-4" />
                    </button>
                  </Link>
                  <button
                    onClick={() => handleDelete(q.id)}
                    className="text-gray-400 hover:text-rose-600 p-1 rounded-md hover:bg-gray-100 transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </td>
            </tr>
          ))}
        </Table>
      )}
    </div>
  );
}

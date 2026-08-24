import React from 'react';
import Link from 'next/link';
import { db } from '@/lib/db';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { HelpCircle, FileCheck2, Users, ClipboardCheck, ArrowRight, Plus } from 'lucide-react';

export const dynamic = 'force-dynamic';

export default async function AdminHomePage() {
  const [questionCount, templateCount, sessionCount, completedCount, pendingGradingCount] =
    await Promise.all([
      db.question.count(),
      db.testTemplate.count(),
      db.testSession.count(),
      db.testSession.count({ where: { status: 'completed' } }),
      db.candidateResponse.count({ where: { needsManualReview: true, manualScore: null } }),
    ]);

  const recentSessions = await db.testSession.findMany({
    take: 5,
    orderBy: { createdAt: 'desc' },
    include: { testTemplate: true },
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-gray-900">Dashboard Overview</h1>
        <p className="text-xs text-gray-500 mt-1">
          Welcome to the Vezapp Candidate Assessment Platform. Monitor tests, review candidate scores, and manage question banks.
        </p>
      </div>

      {/* Stats Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <Card className="!p-4">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-blue-50 text-blue-600 rounded-lg">
              <HelpCircle className="w-5 h-5" />
            </div>
            <div>
              <p className="text-[11px] text-gray-500 font-medium">Question Bank</p>
              <p className="text-lg font-bold text-gray-900">{questionCount}</p>
            </div>
          </div>
        </Card>

        <Card className="!p-4">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-purple-50 text-purple-600 rounded-lg">
              <FileCheck2 className="w-5 h-5" />
            </div>
            <div>
              <p className="text-[11px] text-gray-500 font-medium">Test Templates</p>
              <p className="text-lg font-bold text-gray-900">{templateCount}</p>
            </div>
          </div>
        </Card>

        <Card className="!p-4">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-amber-50 text-amber-600 rounded-lg">
              <Users className="w-5 h-5" />
            </div>
            <div>
              <p className="text-[11px] text-gray-500 font-medium">Total Candidates</p>
              <p className="text-lg font-bold text-gray-900">{sessionCount}</p>
            </div>
          </div>
        </Card>

        <Card className="!p-4">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-[#E6FAF8] text-[#0F9688] rounded-lg">
              <ClipboardCheck className="w-5 h-5" />
            </div>
            <div>
              <p className="text-[11px] text-gray-500 font-medium">Completed Tests</p>
              <p className="text-lg font-bold text-gray-900">{completedCount}</p>
            </div>
          </div>
        </Card>

        <Card className="!p-4">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-rose-50 text-rose-600 rounded-lg">
              <ClipboardCheck className="w-5 h-5" />
            </div>
            <div>
              <p className="text-[11px] text-gray-500 font-medium">Pending Review</p>
              <p className="text-lg font-bold text-gray-900">{pendingGradingCount}</p>
            </div>
          </div>
        </Card>
      </div>

      {/* Quick Actions & Recent Candidates */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card title="Quick Actions" className="lg:col-span-1">
          <div className="space-y-2">
            <Link href="/admin/candidates" className="block">
              <Button className="w-full justify-between" icon={<Plus className="w-4 h-4" />}>
                Assign New Test Link
              </Button>
            </Link>
            <Link href="/admin/questions/new" className="block">
              <Button variant="outline" className="w-full justify-between">
                Add Question to Bank
              </Button>
            </Link>
            <Link href="/admin/grading" className="block">
              <Button variant="outline" className="w-full justify-between">
                Manual Grading Queue ({pendingGradingCount})
              </Button>
            </Link>
            <Link href="/admin/results" className="block">
              <Button variant="outline" className="w-full justify-between">
                View All Results
              </Button>
            </Link>
          </div>
        </Card>

        <Card
          title="Recent Candidates"
          action={
            <Link href="/admin/candidates" className="text-xs text-[#0F9688] font-semibold hover:underline flex items-center gap-1">
              View All <ArrowRight className="w-3 h-3" />
            </Link>
          }
          className="lg:col-span-2"
        >
          {recentSessions.length === 0 ? (
            <p className="text-xs text-gray-500 text-center py-6">No test sessions created yet.</p>
          ) : (
            <div className="divide-y divide-gray-100">
              {recentSessions.map((s: any) => (
                <div key={s.id} className="py-3 flex items-center justify-between">
                  <div>
                    <p className="text-xs font-bold text-gray-900">{s.candidateName}</p>
                    <p className="text-[11px] text-gray-500">{s.testTemplate?.name || 'Standard Assessment'}</p>
                  </div>
                  <div className="flex items-center gap-3">
                    {s.status === 'completed' ? (
                      <Badge variant="teal" size="sm">Completed</Badge>
                    ) : s.status === 'in_progress' ? (
                      <Badge variant="amber" size="sm">In Progress</Badge>
                    ) : (
                      <Badge variant="gray" size="sm">Not Started</Badge>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}

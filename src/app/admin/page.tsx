import React from 'react';
import Link from 'next/link';
import { db } from '@/lib/db';
import { finalizeOverdueSessions } from '@/lib/test-session';
import { Badge } from '@/components/ui/Badge';
import { AdminGreeting } from '@/components/admin/AdminGreeting';
import { 
  BookOpen, 
  FileCheck, 
  Users, 
  ClipboardCheck, 
  Clock, 
  Link2, 
  HelpCircle, 
  BarChart2, 
  ArrowRight 
} from 'lucide-react';

export const dynamic = 'force-dynamic';

export default async function AdminHomePage() {
  await finalizeOverdueSessions();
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
    <div className="space-y-8 max-w-7xl mx-auto">
      {/* Dynamic Greeting Banner based on current time */}
      <AdminGreeting username="Admin User" />

      {/* 5 Stats / KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-3 sm:gap-5">
        {/* Card 1: Question Bank */}
        <div className="bg-white rounded-2xl border border-gray-100/90 shadow-[0_2px_14px_rgba(0,0,0,0.03)] p-3.5 sm:p-5 hover:shadow-[0_4px_20px_rgba(0,0,0,0.06)] transition-all flex items-center gap-3 sm:gap-4">
          <div className="w-9 h-9 sm:w-12 sm:h-12 rounded-full bg-[#E5FAFA] text-[#0DB3AC] flex items-center justify-center shrink-0">
            <BookOpen className="w-4 h-4 sm:w-5 sm:h-5" />
          </div>
          <div className="min-w-0">
            <div className="text-xl sm:text-3xl font-black text-[#089C9A] leading-none">
              {questionCount}
            </div>
            <div className="text-xs font-bold text-gray-900 mt-1 truncate">Total Questions</div>
            <div className="text-[10px] sm:text-[11px] text-gray-400 font-medium leading-tight truncate">in Question Bank</div>
          </div>
        </div>

        {/* Card 2: Test Templates */}
        <div className="bg-white rounded-2xl border border-gray-100/90 shadow-[0_2px_14px_rgba(0,0,0,0.03)] p-3.5 sm:p-5 hover:shadow-[0_4px_20px_rgba(0,0,0,0.06)] transition-all flex items-center gap-3 sm:gap-4">
          <div className="w-9 h-9 sm:w-12 sm:h-12 rounded-full bg-[#F3E8FF] text-[#8C50F5] flex items-center justify-center shrink-0">
            <FileCheck className="w-4 h-4 sm:w-5 sm:h-5" />
          </div>
          <div className="min-w-0">
            <div className="text-xl sm:text-3xl font-black text-[#8C50F5] leading-none">
              {templateCount}
            </div>
            <div className="text-xs font-bold text-gray-900 mt-1 truncate">Ready to Use</div>
            <div className="text-[10px] sm:text-[11px] text-gray-400 font-medium leading-tight truncate">Test Templates</div>
          </div>
        </div>

        {/* Card 3: Registered Candidates */}
        <div className="bg-white rounded-2xl border border-gray-100/90 shadow-[0_2px_14px_rgba(0,0,0,0.03)] p-3.5 sm:p-5 hover:shadow-[0_4px_20px_rgba(0,0,0,0.06)] transition-all flex items-center gap-3 sm:gap-4">
          <div className="w-9 h-9 sm:w-12 sm:h-12 rounded-full bg-[#FEF3C7] text-[#D97706] flex items-center justify-center shrink-0">
            <Users className="w-4 h-4 sm:w-5 sm:h-5" />
          </div>
          <div className="min-w-0">
            <div className="text-xl sm:text-3xl font-black text-[#D97706] leading-none">
              {sessionCount}
            </div>
            <div className="text-xs font-bold text-gray-900 mt-1 truncate">Registered</div>
            <div className="text-[10px] sm:text-[11px] text-gray-400 font-medium leading-tight truncate">Candidates</div>
          </div>
        </div>

        {/* Card 4: Completed Tests */}
        <div className="bg-white rounded-2xl border border-gray-100/90 shadow-[0_2px_14px_rgba(0,0,0,0.03)] p-3.5 sm:p-5 hover:shadow-[0_4px_20px_rgba(0,0,0,0.06)] transition-all flex items-center gap-3 sm:gap-4">
          <div className="w-9 h-9 sm:w-12 sm:h-12 rounded-full bg-[#E0F7F4] text-[#089C9A] flex items-center justify-center shrink-0">
            <ClipboardCheck className="w-4 h-4 sm:w-5 sm:h-5" />
          </div>
          <div className="min-w-0">
            <div className="text-xl sm:text-3xl font-black text-[#089C9A] leading-none">
              {completedCount}
            </div>
            <div className="text-xs font-bold text-gray-900 mt-1 truncate">Completed</div>
            <div className="text-[10px] sm:text-[11px] text-gray-400 font-medium leading-tight truncate">All Time</div>
          </div>
        </div>

        {/* Card 5: Tests Pending Review */}
        <div className="col-span-2 sm:col-span-1 lg:col-span-1 bg-white rounded-2xl border border-gray-100/90 shadow-[0_2px_14px_rgba(0,0,0,0.03)] p-3.5 sm:p-5 hover:shadow-[0_4px_20px_rgba(0,0,0,0.06)] transition-all flex items-center gap-3 sm:gap-4">
          <div className="w-9 h-9 sm:w-12 sm:h-12 rounded-full bg-[#FFE4E6] text-[#E11D48] flex items-center justify-center shrink-0">
            <Clock className="w-4 h-4 sm:w-5 sm:h-5" />
          </div>
          <div className="min-w-0">
            <div className="text-xl sm:text-3xl font-black text-[#E11D48] leading-none">
              {pendingGradingCount}
            </div>
            <div className="text-xs font-bold text-gray-900 mt-1 truncate">Pending Review</div>
            <div className="text-[10px] sm:text-[11px] text-gray-400 font-medium leading-tight truncate">Answers to grade</div>
          </div>
        </div>
      </div>

      {/* Bottom 2-Column Split: Quick Actions & Recent Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 sm:gap-8 items-start">
        {/* Left Column: Quick Actions Card */}
        <div className="bg-white rounded-3xl border border-gray-100/90 shadow-[0_2px_18px_rgba(0,0,0,0.03)] p-6 sm:p-7">
          <h2 className="text-base font-bold text-gray-950 mb-5">Quick Actions</h2>

          <div className="space-y-3">
            {/* Action 1 */}
            <Link
              href="/admin/candidates"
              className="p-3.5 rounded-2xl border border-gray-100 hover:border-teal-200 hover:shadow-xs bg-white hover:bg-[#F0FAF8] transition-all flex items-center justify-between group cursor-pointer"
            >
              <div className="flex items-center gap-3.5">
                <div className="w-10 h-10 rounded-xl bg-[#E6F8F5] text-[#0DB3AC] flex items-center justify-center shrink-0 transition-transform group-hover:scale-105">
                  <Link2 className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-xs sm:text-sm font-bold text-gray-900 leading-tight">
                    Assign New Test Link
                  </h3>
                  <p className="text-[11px] sm:text-xs text-gray-400 font-medium mt-0.5">
                    Create and share a new test link
                  </p>
                </div>
              </div>
              <ArrowRight className="w-4 h-4 text-gray-400 group-hover:text-[#0DB3AC] group-hover:translate-x-1 transition-all shrink-0 mr-1" />
            </Link>

            {/* Action 2 */}
            <Link
              href="/admin/questions/new"
              className="p-3.5 rounded-2xl border border-gray-100 hover:border-teal-200 hover:shadow-xs bg-white hover:bg-[#F0FAF8] transition-all flex items-center justify-between group cursor-pointer"
            >
              <div className="flex items-center gap-3.5">
                <div className="w-10 h-10 rounded-xl bg-[#E6F8F5] text-[#0DB3AC] flex items-center justify-center shrink-0 transition-transform group-hover:scale-105">
                  <HelpCircle className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-xs sm:text-sm font-bold text-gray-900 leading-tight">
                    Add Question to Bank
                  </h3>
                  <p className="text-[11px] sm:text-xs text-gray-400 font-medium mt-0.5">
                    Expand your question repository
                  </p>
                </div>
              </div>
              <ArrowRight className="w-4 h-4 text-gray-400 group-hover:text-[#0DB3AC] group-hover:translate-x-1 transition-all shrink-0 mr-1" />
            </Link>

            {/* Action 3 */}
            <Link
              href="/admin/grading"
              className="p-3.5 rounded-2xl border border-gray-100 hover:border-teal-200 hover:shadow-xs bg-white hover:bg-[#F0FAF8] transition-all flex items-center justify-between group cursor-pointer"
            >
              <div className="flex items-center gap-3.5">
                <div className="w-10 h-10 rounded-xl bg-[#E6F8F5] text-[#0DB3AC] flex items-center justify-center shrink-0 transition-transform group-hover:scale-105">
                  <ClipboardCheck className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-xs sm:text-sm font-bold text-gray-900 leading-tight">
                    Manual Grading Queue ({pendingGradingCount})
                  </h3>
                  <p className="text-[11px] sm:text-xs text-gray-400 font-medium mt-0.5">
                    Review and grade tests manually
                  </p>
                </div>
              </div>
              <ArrowRight className="w-4 h-4 text-gray-400 group-hover:text-[#0DB3AC] group-hover:translate-x-1 transition-all shrink-0 mr-1" />
            </Link>

            {/* Action 4 */}
            <Link
              href="/admin/results"
              className="p-3.5 rounded-2xl border border-gray-100 hover:border-teal-200 hover:shadow-xs bg-white hover:bg-[#F0FAF8] transition-all flex items-center justify-between group cursor-pointer"
            >
              <div className="flex items-center gap-3.5">
                <div className="w-10 h-10 rounded-xl bg-[#E6F8F5] text-[#0DB3AC] flex items-center justify-center shrink-0 transition-transform group-hover:scale-105">
                  <BarChart2 className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-xs sm:text-sm font-bold text-gray-900 leading-tight">
                    View All Results
                  </h3>
                  <p className="text-[11px] sm:text-xs text-gray-400 font-medium mt-0.5">
                    Explore all assessment results
                  </p>
                </div>
              </div>
              <ArrowRight className="w-4 h-4 text-gray-400 group-hover:text-[#0DB3AC] group-hover:translate-x-1 transition-all shrink-0 mr-1" />
            </Link>
          </div>
        </div>

        {/* Right Column: Recent Activity Card */}
        <div className="bg-white rounded-3xl border border-gray-100/90 shadow-[0_2px_18px_rgba(0,0,0,0.02)] p-6 sm:p-7 min-h-[380px] flex flex-col justify-between">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-bold text-gray-950">Recent Activity</h2>
            <Link
              href="/admin/candidates"
              className="text-xs font-bold text-[#0DB3AC] hover:text-[#089C9A] flex items-center gap-1 group transition-colors"
            >
              <span>View All</span>
              <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
            </Link>
          </div>

          {recentSessions.length === 0 ? (
            <div className="flex flex-col items-center justify-center text-center py-8 my-auto">
              {/* Illustration graphic */}
              <div className="relative mb-5 scale-90 sm:scale-100">
                <svg
                  width="180"
                  height="110"
                  viewBox="0 0 180 110"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                  className="mx-auto"
                >
                  {/* Browser window */}
                  <rect x="10" y="10" width="160" height="90" rx="8" fill="#F8FBFC" stroke="#E2E8F0" strokeWidth="2" />
                  <path d="M10 26H170" stroke="#E2E8F0" strokeWidth="2" />
                  <circle cx="22" cy="18" r="2.5" fill="#CBD5E1" />
                  <circle cx="30" cy="18" r="2.5" fill="#CBD5E1" />
                  <circle cx="38" cy="18" r="2.5" fill="#CBD5E1" />
                  
                  {/* Placeholders */}
                  <rect x="22" y="38" width="36" height="24" rx="4" fill="#E2E8F0" opacity="0.6" />
                  <rect x="66" y="38" width="70" height="6" rx="3" fill="#E2E8F0" opacity="0.8" />
                  <rect x="66" y="50" width="90" height="6" rx="3" fill="#E2E8F0" opacity="0.5" />
                  <rect x="22" y="70" width="36" height="20" rx="4" fill="#E2E8F0" opacity="0.6" />
                  <rect x="66" y="70" width="80" height="6" rx="3" fill="#E2E8F0" opacity="0.8" />
                  
                  {/* Pie Badge */}
                  <circle cx="156" cy="22" r="14" fill="#0DB3AC" />
                  <path d="M156 8A14 14 0 0 1 170 22H156V8Z" fill="#18E6D2" />
                </svg>
              </div>

              <h3 className="text-sm font-bold text-gray-900 mb-1.5">No recent activity</h3>
              <p className="text-xs text-gray-400 max-w-xs leading-relaxed mx-auto font-normal">
                You don&apos;t have any test sessions or candidate activity yet. Get started by assigning a test link or inviting candidates.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-gray-100 my-auto">
              {recentSessions.map((s: any) => (
                <div key={s.id} className="py-3 flex items-center justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-bold text-gray-900 truncate">{s.candidateName}</p>
                    <p className="text-[11px] text-gray-500 truncate">{s.testTemplate?.name || 'Standard Assessment'}</p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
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
        </div>
      </div>
    </div>
  );
}

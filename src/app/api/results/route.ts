import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/admin-guard';
import { db } from '@/lib/db';
import { getPerformance, minutesTaken } from '@/lib/performance';
import { finalizeOverdueSessions } from '@/lib/test-session';

export async function GET() {
  const denied = await requireAdmin();
  if (denied) return denied;

  try {
    await finalizeOverdueSessions();
    const [sessions, templates] = await Promise.all([
      db.testSession.findMany({
        orderBy: { createdAt: 'desc' },
        include: {
          responses: { select: { questionId: true, answer: true, autoScore: true, manualScore: true, needsManualReview: true } },
        },
      }),
      db.testTemplate.findMany({
        select: {
          id: true,
          name: true,
          timeLimitMinutes: true,
          testQuestions: { select: { question: { select: { id: true, category: true, difficulty: true } } } },
        },
      }),
    ]);
    const templateById = new Map(templates.map((t) => [t.id, t]));

    const results = sessions.map((s) => {
      const template = templateById.get(s.testTemplateId);
      const performance = getPerformance(template?.testQuestions.map((tq) => tq.question) ?? [], s.responses);
      return {
        id: s.id,
        accessCode: s.accessCode,
        candidateName: s.candidateName,
        candidateEmail: s.candidateEmail,
        roleAppliedFor: s.roleAppliedFor,
        templateId: s.testTemplateId,
        templateName: template?.name ?? 'Deleted test',
        timeLimitMinutes: template?.timeLimitMinutes ?? 60,
        status: s.status,
        startedAt: s.startedAt,
        submittedAt: s.submittedAt,
        createdAt: s.createdAt,
        timeTakenMinutes: minutesTaken(s.startedAt, s.submittedAt),
        tabSwitchCount: s.tabSwitchCount,
        totalQuestions: performance.total,
        passedCount: performance.earned,
        scorePercentage: performance.percent,
        pendingReviewCount: performance.toGrade,
        performance,
      };
    });

    return NextResponse.json({ success: true, results });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message || 'Failed to fetch assessment results' }, { status: 500 });
  }
}

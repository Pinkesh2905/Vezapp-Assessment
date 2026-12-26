import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { CATEGORY_IDS } from '@/config/categories';
import { finalizeOverdueSessions } from '@/lib/test-session';

export async function GET(request: Request) {
  try {
    await finalizeOverdueSessions();
    const { searchParams } = new URL(request.url);
    const templateId = searchParams.get('templateId');
    const status = searchParams.get('status');

    const where: any = {};
    if (templateId && templateId !== 'all') {
      where.testTemplateId = templateId;
    }
    if (status && status !== 'all') {
      where.status = status;
    }

    const sessions = await db.testSession.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      include: {
        testTemplate: {
          include: {
            testQuestions: {
              include: { question: { select: { category: true } } },
            },
          },
        },
        responses: {
          include: { question: { select: { category: true } } },
        },
      },
    });

    // Calculate score metrics per candidate session
    const results = sessions.map((s: any) => {
      const totalQuestions = s.testTemplate?.testQuestions.length || 0;
      let passedCount = 0;
      let pendingReviewCount = 0;

      const sectionScores: Record<string, { total: number; passed: number }> = Object.fromEntries(
        CATEGORY_IDS.map((id) => [id, { total: 0, passed: 0 }])
      );

      // Tally total questions configured per section
      s.testTemplate?.testQuestions.forEach((tq: any) => {
        const cat = tq.question.category;
        if (sectionScores[cat]) {
          sectionScores[cat].total += 1;
        }
      });

      // Tally candidate responses and scores
      s.responses.forEach((resp: any) => {
        const cat = resp.question.category;
        const isPassed = resp.manualScore === 'pass' || (resp.manualScore === null && resp.autoScore === 'pass');
        const isPartial = resp.manualScore === 'partial';

        if (isPassed) {
          passedCount += 1;
          if (sectionScores[cat]) sectionScores[cat].passed += 1;
        } else if (isPartial) {
          passedCount += 0.5;
          if (sectionScores[cat]) sectionScores[cat].passed += 0.5;
        }

        if (resp.needsManualReview && resp.manualScore === null) {
          pendingReviewCount += 1;
        }
      });

      const scorePercentage = totalQuestions > 0 ? Math.round((passedCount / totalQuestions) * 100) : 0;

      // Calculate time taken
      let timeTakenMinutes = 0;
      if (s.startedAt && s.submittedAt) {
        const diffMs = new Date(s.submittedAt).getTime() - new Date(s.startedAt).getTime();
        timeTakenMinutes = Math.max(1, Math.round(diffMs / (1000 * 60)));
      }

      return {
        id: s.id,
        accessCode: s.accessCode,
        candidateName: s.candidateName,
        candidateEmail: s.candidateEmail,
        roleAppliedFor: s.roleAppliedFor,
        templateName: s.testTemplate?.name || 'Standard Assessment',
        status: s.status,
        startedAt: s.startedAt,
        submittedAt: s.submittedAt,
        timeTakenMinutes,
        tabSwitchCount: s.tabSwitchCount,
        totalQuestions,
        passedCount,
        scorePercentage,
        pendingReviewCount,
        sectionScores,
        createdAt: s.createdAt,
      };
    });

    return NextResponse.json({ success: true, results });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to fetch assessment results' },
      { status: 500 }
    );
  }
}

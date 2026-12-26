import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { CATEGORIES } from '@/config/categories';
import { finalizeSession, isOverdue, remainingMs, resolveAccessCode } from '@/lib/test-session';

/**
 * What the candidate's browser may know. Questions are sent only while the test is running, and
 * correct answers, scores and interviewer notes are never sent.
 */
export async function GET(
  request: Request,
  { params }: { params: Promise<{ accessCode: string }> }
) {
  try {
    const accessCode = await resolveAccessCode((await params).accessCode);
    const load = () =>
      db.testSession.findUnique({
        where: { accessCode: accessCode ?? '' },
        include: {
          testTemplate: {
            include: {
              testQuestions: {
                orderBy: { sectionOrder: 'asc' },
                include: {
                  question: {
                    select: {
                      id: true,
                      category: true,
                      questionType: true,
                      difficulty: true,
                      questionText: true,
                      options: true,
                      sampleGridData: true,
                      expectedStatementType: true,
                      schemaReference: true,
                    },
                  },
                },
              },
            },
          },
          responses: { select: { questionId: true, answer: true, queryOutput: true, queryAttempts: true } },
        },
      });

    let session = accessCode ? await load() : null;
    if (!session) {
      return NextResponse.json(
        { success: false, error: 'Invalid access code or session not found.' },
        { status: 404 }
      );
    }

    if (isOverdue(session)) {
      await finalizeSession(session.id);
      session = (await load())!;
    }

    const running = session.status === 'in_progress';
    const questions = session.testTemplate.testQuestions;
    const present = new Set(questions.map((tq) => tq.question.category));

    return NextResponse.json({
      success: true,
      session: {
        accessCode: session.accessCode,
        candidateName: session.candidateName,
        status: session.status,
        isLocked: session.isLocked,
        expired: session.status === 'not_started' && session.expiresAt.getTime() < Date.now(),
        remainingSeconds: Math.max(0, Math.floor(remainingMs(session) / 1000)),
        questionCount: questions.length,
        sections: CATEGORIES.filter((c) => present.has(c.id)).map((c) => c.label),
        testTemplate: {
          name: session.testTemplate.name,
          timeLimitMinutes: session.testTemplate.timeLimitMinutes,
          testQuestions: running ? questions.map((tq) => ({ question: tq.question })) : [],
        },
        responses: running ? session.responses : [],
      },
    });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to retrieve test session' },
      { status: 500 }
    );
  }
}

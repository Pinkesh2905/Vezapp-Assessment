import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { finalizeSession, findSession, isOverdue } from '@/lib/test-session';

export async function POST(
  request: Request,
  { params }: { params: Promise<{ accessCode: string }> }
) {
  try {
    const { accessCode } = await params;
    const body = await request.json().catch(() => ({}));
    const session = await findSession(accessCode);

    if (!session) {
      return NextResponse.json({ success: false, error: 'Session not found' }, { status: 404 });
    }
    if (session.status === 'completed') {
      return NextResponse.json({ success: true, message: 'Already submitted' });
    }
    if (session.status !== 'in_progress') {
      return NextResponse.json({ success: false, error: 'The assessment has not been started yet.' }, { status: 400 });
    }

    // The browser sends all its answers again, in case an autosave was lost on a bad connection
    if (body.answers && typeof body.answers === 'object' && !isOverdue(session)) {
      const [questions, saved] = await Promise.all([
        db.testQuestion.findMany({ where: { testTemplateId: session.testTemplateId }, select: { questionId: true } }),
        db.candidateResponse.findMany({ where: { sessionId: session.id }, select: { questionId: true, answer: true } }),
      ]);
      const savedAnswers = new Map(saved.map((r) => [r.questionId, r.answer]));
      const changed = questions
        .map((q) => ({ questionId: q.questionId, answer: body.answers[q.questionId] }))
        .filter((a) => typeof a.answer === 'string' && a.answer !== (savedAnswers.get(a.questionId) ?? ''));
      await Promise.all(
        changed.map(({ questionId, answer }) =>
          db.candidateResponse.upsert({
            where: { sessionId_questionId: { sessionId: session.id, questionId } },
            update: { answer: answer.slice(0, 20000) },
            create: { sessionId: session.id, questionId, answer: answer.slice(0, 20000) },
          })
        )
      );
    }

    await finalizeSession(session.id);
    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to submit test' },
      { status: 500 }
    );
  }
}

import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { answerBlockedReason, findSession } from '@/lib/test-session';

const MAX_ANSWER_LENGTH = 20000;

export async function POST(
  request: Request,
  { params }: { params: Promise<{ accessCode: string }> }
) {
  try {
    const { accessCode } = await params;
    const { questionId, answer } = await request.json();

    if (typeof questionId !== 'string' || typeof answer !== 'string') {
      return NextResponse.json({ success: false, error: 'questionId and answer are required' }, { status: 400 });
    }

    const session = await findSession(accessCode);
    if (!session) {
      return NextResponse.json({ success: false, error: 'Session not found' }, { status: 404 });
    }

    const blocked = answerBlockedReason(session);
    if (blocked) {
      return NextResponse.json({ success: false, error: blocked, closed: true }, { status: 403 });
    }

    const inTest = await db.testQuestion.findUnique({
      where: { testTemplateId_questionId: { testTemplateId: session.testTemplateId, questionId } },
      select: { id: true },
    });
    if (!inTest) {
      return NextResponse.json({ success: false, error: 'Question is not part of this test' }, { status: 400 });
    }

    const text = answer.slice(0, MAX_ANSWER_LENGTH);
    await db.candidateResponse.upsert({
      where: { sessionId_questionId: { sessionId: session.id, questionId } },
      update: { answer: text },
      create: { sessionId: session.id, questionId, answer: text },
    });

    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to save answer' },
      { status: 500 }
    );
  }
}

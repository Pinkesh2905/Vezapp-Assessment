import { NextResponse } from 'next/server';
import { db } from '@/lib/db';

export async function POST(
  request: Request,
  { params }: { params: Promise<{ accessCode: string }> }
) {
  try {
    const { accessCode } = await params;
    const { questionId, answer, queryOutput } = await request.json();

    const session = await db.testSession.findUnique({
      where: { accessCode },
    });

    if (!session) {
      return NextResponse.json({ success: false, error: 'Session not found' }, { status: 404 });
    }

    if (session.status === 'completed') {
      return NextResponse.json(
        { success: false, error: 'Test has already been completed.' },
        { status: 400 }
      );
    }

    const response = await db.candidateResponse.upsert({
      where: {
        sessionId_questionId: {
          sessionId: session.id,
          questionId,
        },
      },
      update: {
        answer,
        ...(queryOutput ? { queryOutput: JSON.stringify(queryOutput) } : {}),
      },
      create: {
        sessionId: session.id,
        questionId,
        answer,
        ...(queryOutput ? { queryOutput: JSON.stringify(queryOutput) } : {}),
      },
    });

    return NextResponse.json({ success: true, response });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to save answer' },
      { status: 500 }
    );
  }
}

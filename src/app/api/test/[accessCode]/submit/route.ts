import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { scoreSession } from '@/lib/scoring';

export async function POST(
  request: Request,
  { params }: { params: Promise<{ accessCode: string }> }
) {
  try {
    const { accessCode } = await params;
    const session = await db.testSession.findUnique({
      where: { accessCode },
    });

    if (!session) {
      return NextResponse.json({ success: false, error: 'Session not found' }, { status: 404 });
    }

    if (session.status === 'completed') {
      return NextResponse.json({ success: true, message: 'Already submitted', session });
    }

    const updatedSession = await db.testSession.update({
      where: { accessCode },
      data: {
        status: 'completed',
        submittedAt: new Date(),
      },
    });

    // Run automated scoring on all responses
    try {
      await scoreSession(session.id);
    } catch (scoringErr) {
      console.error('Error during auto-scoring session:', scoringErr);
    }

    return NextResponse.json({ success: true, session: updatedSession });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to submit test' },
      { status: 500 }
    );
  }
}

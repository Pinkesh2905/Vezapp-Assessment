import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { findSession } from '@/lib/test-session';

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
      return NextResponse.json(
        { success: false, error: 'This test has already been submitted and completed.' },
        { status: 400 }
      );
    }

    if (session.status === 'not_started') {
      if (session.expiresAt.getTime() < Date.now()) {
        return NextResponse.json(
          { success: false, error: 'This test link has expired. Please ask your interviewer for a new one.' },
          { status: 403 }
        );
      }
      const typedName = typeof body.candidateName === 'string' ? body.candidateName.trim().slice(0, 120) : '';
      // Conditional update: a double click cannot restart the clock
      await db.testSession.updateMany({
        where: { id: session.id, status: 'not_started' },
        data: {
          candidateName: typedName || session.candidateName,
          status: 'in_progress',
          startedAt: new Date(),
        },
      });
    }

    return NextResponse.json({ success: true, accessCode: session.accessCode });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to start test' },
      { status: 500 }
    );
  }
}

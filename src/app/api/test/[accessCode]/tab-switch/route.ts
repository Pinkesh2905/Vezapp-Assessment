import { NextResponse } from 'next/server';
import { db } from '@/lib/db';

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

    if (session.status !== 'completed') {
      await db.testSession.update({
        where: { accessCode },
        data: {
          tabSwitchCount: { increment: 1 },
        },
      });
    }

    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to log tab switch' },
      { status: 500 }
    );
  }
}

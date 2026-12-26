import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { resolveAccessCode } from '@/lib/test-session';

export async function POST(
  request: Request,
  { params }: { params: Promise<{ accessCode: string }> }
) {
  try {
    const accessCode = await resolveAccessCode((await params).accessCode);
    if (!accessCode) {
      return NextResponse.json({ success: false, error: 'Session not found' }, { status: 404 });
    }
    // Count only while the test is running (leaving full screen after submitting is normal)
    await db.testSession.updateMany({
      where: { accessCode, status: 'in_progress' },
      data: { tabSwitchCount: { increment: 1 } },
    });
    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to log tab switch' },
      { status: 500 }
    );
  }
}

import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { finalizeOverdueSessions } from '@/lib/test-session';

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    await finalizeOverdueSessions();
    const session = await db.testSession.findUnique({
      where: { id },
      include: {
        testTemplate: {
          include: {
            testQuestions: {
              orderBy: { sectionOrder: 'asc' },
              include: { question: true },
            },
          },
        },
        responses: {
          include: { question: true },
        },
      },
    });

    if (!session) {
      return NextResponse.json({ success: false, error: 'Candidate session not found' }, { status: 404 });
    }

    return NextResponse.json({ success: true, session });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to fetch candidate report' },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    await db.testSession.delete({
      where: { id },
    });

    return NextResponse.json({ success: true, message: 'Candidate session deleted' });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to delete session' },
      { status: 500 }
    );
  }
}

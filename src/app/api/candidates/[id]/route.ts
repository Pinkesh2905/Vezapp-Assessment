import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/admin-guard';
import { db } from '@/lib/db';
import { getPerformance } from '@/lib/performance';
import { finalizeOverdueSessions } from '@/lib/test-session';

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const denied = await requireAdmin();
  if (denied) return denied;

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
        responses: true,
      },
    });

    if (!session) {
      return NextResponse.json({ success: false, error: 'Candidate session not found' }, { status: 404 });
    }

    // Place among everyone who finished the same test. Equal scores share a place.
    const questions = session.testTemplate.testQuestions.map((tq) => tq.question);
    const peers = await db.testSession.findMany({
      where: { testTemplateId: session.testTemplateId, status: 'completed' },
      select: {
        responses: { select: { questionId: true, answer: true, autoScore: true, manualScore: true, needsManualReview: true } },
      },
    });
    const own = getPerformance(questions, session.responses).earned;
    const better = peers.filter((p) => getPerformance(questions, p.responses).earned > own).length;

    return NextResponse.json({ success: true, session, place: { rank: better + 1, of: peers.length } });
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
  const denied = await requireAdmin();
  if (denied) return denied;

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

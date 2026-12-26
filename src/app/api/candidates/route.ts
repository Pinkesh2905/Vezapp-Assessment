import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { finalizeOverdueSessions, newAccessCode } from '@/lib/test-session';

export async function GET() {
  try {
    await finalizeOverdueSessions();
    const sessions = await db.testSession.findMany({
      orderBy: { createdAt: 'desc' },
      include: {
        testTemplate: {
          select: { name: true, timeLimitMinutes: true },
        },
        responses: {
          select: { id: true, isAutoGraded: true, autoScore: true, manualScore: true },
        },
      },
    });

    return NextResponse.json({ success: true, sessions });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to fetch candidate sessions' },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const candidateName = String(body.candidateName || '').trim();
    const { candidateEmail, roleAppliedFor, testTemplateId, expiryDays = 7 } = body;

    if (!candidateName || !testTemplateId) {
      return NextResponse.json(
        { success: false, error: 'Candidate name and test template are required' },
        { status: 400 }
      );
    }

    const accessCode = newAccessCode();
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + Number(expiryDays));

    const session = await db.testSession.create({
      data: {
        accessCode,
        candidateName,
        candidateEmail: candidateEmail || null,
        roleAppliedFor: roleAppliedFor || 'Data Analyst',
        testTemplateId,
        expiresAt,
        status: 'not_started',
      },
      include: {
        testTemplate: true,
      },
    });

    return NextResponse.json({ success: true, session });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to assign test session' },
      { status: 500 }
    );
  }
}

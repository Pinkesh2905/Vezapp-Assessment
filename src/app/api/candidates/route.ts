import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/admin-guard';
import { db } from '@/lib/db';
import { mailReady } from '@/lib/mailer';
import { finalizeOverdueSessions, newAccessCode } from '@/lib/test-session';

export async function GET() {
  const denied = await requireAdmin();
  if (denied) return denied;

  try {
    await finalizeOverdueSessions();
    const sessions = await db.testSession.findMany({
      orderBy: { createdAt: 'desc' },
      include: {
        testTemplate: {
          select: { name: true, timeLimitMinutes: true, _count: { select: { testQuestions: true } } },
        },
      },
    });

    return NextResponse.json({ success: true, sessions, mailReady: mailReady() });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to fetch candidate sessions' },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  const denied = await requireAdmin();
  if (denied) return denied;

  try {
    const body = await request.json();
    const candidateName = String(body.candidateName || '').trim();
    const candidateEmail = String(body.candidateEmail || '').trim();
    const { roleAppliedFor, testTemplateId, expiryDays = 7 } = body;

    if (!candidateName || !testTemplateId) {
      return NextResponse.json(
        { success: false, error: 'Candidate name and test template are required' },
        { status: 400 }
      );
    }

    // One plain address only, so nobody else can be added to the invitation mail
    if (candidateEmail && !/^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+$/.test(candidateEmail)) {
      return NextResponse.json({ success: false, error: 'Please check the email address.' }, { status: 400 });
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
        testTemplate: { select: { name: true, timeLimitMinutes: true, _count: { select: { testQuestions: true } } } },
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

import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/admin-guard';
import { db } from '@/lib/db';
import { buildInvite } from '@/lib/invite';
import { mailReady, sendMail } from '@/lib/mailer';

const fail = (error: string, status: number) => NextResponse.json({ success: false, error }, { status });

/** Mails the test link to the candidate. Only signed-in admins reach this (see proxy.ts). */
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const denied = await requireAdmin();
  if (denied) return denied;

  if (!mailReady()) return fail('No mail account is connected.', 503);

  const { id } = await params;
  const session = await db.testSession.findUnique({
    where: { id },
    include: { testTemplate: { select: { name: true, timeLimitMinutes: true, _count: { select: { testQuestions: true } } } } },
  });
  if (!session) return fail('This candidate no longer exists.', 404);
  if (!session.candidateEmail) return fail('This candidate has no email address.', 400);
  if (session.status === 'completed') return fail('This candidate has already finished the test.', 400);
  if (session.expiresAt < new Date()) return fail('This link has expired. Create a new one.', 400);

  try {
    await sendMail({
      to: session.candidateEmail,
      ...buildInvite({
        candidateName: session.candidateName,
        testName: session.testTemplate.name,
        minutes: session.testTemplate.timeLimitMinutes,
        questions: session.testTemplate._count.testQuestions,
        expiresAt: session.expiresAt,
        link: new URL(`/test/${session.accessCode}`, request.url).href,
      }),
    });
    return NextResponse.json({ success: true });
  } catch (err) {
    console.error('Invitation mail failed', err);
    return fail('The mail could not be sent. Check the mail account settings, or copy the link and send it yourself.', 502);
  }
}

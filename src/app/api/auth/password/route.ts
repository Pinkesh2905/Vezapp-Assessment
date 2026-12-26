import { NextResponse } from 'next/server';
import { currentAdmin, loginEnded } from '@/lib/admin-guard';
import { hashAdminPassword, setAdminSession, verifyAdminPassword } from '@/lib/auth';
import { db } from '@/lib/db';
import { passwordProblem } from '@/lib/password-rules';

const refuse = (error: string, status = 400) => NextResponse.json({ success: false, error }, { status });

export async function POST(request: Request) {
  try {
    const admin = await currentAdmin();
    if (!admin) return loginEnded();

    const body = await request.json().catch(() => null);
    const current = body?.currentPassword;
    const next = body?.newPassword;
    if (typeof current !== 'string' || typeof next !== 'string' || !current) return refuse('Fill in both passwords.');
    if (!(await verifyAdminPassword(current, admin.passwordHash))) return refuse('The current password is wrong.', 403);
    const problem = passwordProblem(next, current);
    if (problem) return refuse(problem);

    const passwordHash = await hashAdminPassword(next);
    // Only if nobody changed it in the meantime
    const { count } = await db.admin.updateMany({ where: { id: admin.id, passwordHash: admin.passwordHash }, data: { passwordHash } });
    if (count !== 1) return refuse('The password was just changed somewhere else. Reload the page.', 409);

    // Every other login has the old stamp and ends here. This device gets a new one.
    await setAdminSession({ username: admin.username, passwordHash });
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Password change failed', error);
    return refuse('The password could not be changed. Try again.', 500);
  }
}

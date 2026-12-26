import { NextResponse } from 'next/server';
import { redirect } from 'next/navigation';
import { db } from '@/lib/db';
import { clearAdminSession, passwordStamp, readAdminSession, sameText } from '@/lib/auth';

/** The logged-in admin, or null. A login made before the last password change does not count. */
export async function currentAdmin() {
  const session = await readAdminSession();
  if (!session) return null;
  const admin = await db.admin.findUnique({ where: { username: session.username } });
  return admin && sameText(session.stamp, passwordStamp(admin.passwordHash)) ? admin : null;
}

/** Without the cookie, the next page load goes to the login page. */
export async function loginEnded() {
  await clearAdminSession();
  return NextResponse.json({ success: false, error: 'Your login has ended. Log in again.' }, { status: 401 });
}

/** First line of every admin route: `const denied = await requireAdmin(); if (denied) return denied;` */
export async function requireAdmin() {
  return (await currentAdmin()) ? null : loginEnded();
}

/** First line of every admin page that reads the database itself. The proxy removes the old cookie at this address. */
export async function requireAdminPage() {
  if (!(await currentAdmin())) redirect('/admin/login?ended=1');
}

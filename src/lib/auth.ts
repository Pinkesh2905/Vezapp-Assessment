import { cookies } from 'next/headers';
import bcrypt from 'bcryptjs';
import crypto from 'crypto';

const ADMIN_COOKIE_NAME = 'vezapp_admin_session';
const SESSION_MAX_AGE = 60 * 60 * 24 * 7; // 7 days in seconds

function getSessionSecret(): string {
  const secret = process.env.SESSION_SECRET;
  if (secret && secret.length >= 16) {
    return secret;
  }
  // No usable SESSION_SECRET: derive one from another private value. Never use a constant here:
  // this code is on GitHub, so anyone who can read it could sign their own admin cookie.
  const privateValue = process.env.TURSO_AUTH_TOKEN;
  if (privateValue) {
    return crypto.createHash('sha256').update(`vezapp-session:${privateValue}`).digest('hex');
  }
  if (process.env.NODE_ENV === 'production') {
    throw new Error('SESSION_SECRET is not set (needs at least 16 characters).');
  }
  return 'vezapp-local-development-only-secret';
}

const sign = (text: string) => crypto.createHmac('sha256', getSessionSecret()).update(text).digest('hex');

/** Changes with the password, so a login made with an old password stops working. */
export const passwordStamp = (passwordHash: string) => sign(`password:${passwordHash}`).slice(0, 32);

export const sameText = (a: string, b: string) => a.length === b.length && crypto.timingSafeEqual(Buffer.from(a), Buffer.from(b));

export interface AdminSession {
  username: string;
  stamp: string;
}

/**
 * Token format: `username:expiry:password stamp:signature`.
 * This checks signature and expiry only. Routes that give out data use requireAdmin(), which also checks the password stamp.
 */
export function verifySessionToken(token: string): AdminSession | null {
  try {
    const parts = token.split(':');
    if (parts.length !== 4) return null;
    const [username, expiry, stamp, signature] = parts;
    if (!(Number(expiry) > Date.now() / 1000)) return null;
    return sameText(signature, sign(`${username}:${expiry}:${stamp}`)) ? { username, stamp } : null;
  } catch {
    return null;
  }
}

export async function verifyAdminPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

export const hashAdminPassword = (password: string) => bcrypt.hash(password, 12);

export async function setAdminSession(admin: { username: string; passwordHash: string }) {
  const payload = `${admin.username}:${Math.floor(Date.now() / 1000) + SESSION_MAX_AGE}:${passwordStamp(admin.passwordHash)}`;
  const token = `${payload}:${sign(payload)}`;
  const cookieStore = await cookies();
  cookieStore.set(ADMIN_COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: SESSION_MAX_AGE,
  });
}

export async function clearAdminSession() {
  const cookieStore = await cookies();
  cookieStore.delete(ADMIN_COOKIE_NAME);
}

export async function readAdminSession(): Promise<AdminSession | null> {
  const token = (await cookies()).get(ADMIN_COOKIE_NAME)?.value;
  return token ? verifySessionToken(token) : null;
}

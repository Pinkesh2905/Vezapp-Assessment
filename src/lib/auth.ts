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

/**
 * Create an HMAC-SHA256 signed session token.
 * Format: `username:expiryTimestamp:signature`
 */
function createSessionToken(username: string): string {
  const secret = getSessionSecret();
  const expiry = Math.floor(Date.now() / 1000) + SESSION_MAX_AGE;
  const payload = `${username}:${expiry}`;
  const signature = crypto
    .createHmac('sha256', secret)
    .update(payload)
    .digest('hex');
  return `${payload}:${signature}`;
}

/**
 * Verify an HMAC-SHA256 signed session token.
 * Returns the username if valid, null otherwise.
 */
export function verifySessionToken(token: string): string | null {
  try {
    const secret = getSessionSecret();
    const parts = token.split(':');
    if (parts.length !== 3) return null;

    const [username, expiryStr, signature] = parts;
    const expiry = parseInt(expiryStr, 10);

    // Check expiry
    if (isNaN(expiry) || Math.floor(Date.now() / 1000) > expiry) {
      return null;
    }

    // Verify HMAC signature
    const payload = `${username}:${expiryStr}`;
    const expectedSignature = crypto
      .createHmac('sha256', secret)
      .update(payload)
      .digest('hex');

    // Timing-safe comparison to prevent timing attacks
    if (signature.length !== expectedSignature.length) return null;
    const sigBuffer = Buffer.from(signature, 'hex');
    const expectedBuffer = Buffer.from(expectedSignature, 'hex');
    if (sigBuffer.length !== expectedBuffer.length) return null;
    if (!crypto.timingSafeEqual(sigBuffer, expectedBuffer)) return null;

    return username;
  } catch {
    return null;
  }
}

export async function verifyAdminPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

export async function setAdminSession(username: string) {
  const token = createSessionToken(username);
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

export async function isAdminAuthenticated(): Promise<boolean> {
  const cookieStore = await cookies();
  const session = cookieStore.get(ADMIN_COOKIE_NAME);
  if (!session?.value) return false;
  return verifySessionToken(session.value) !== null;
}

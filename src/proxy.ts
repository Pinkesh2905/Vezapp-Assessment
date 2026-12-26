import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { verifySessionToken } from '@/lib/auth';

const ADMIN_COOKIE_NAME = 'vezapp_admin_session';

/**
 * Next.js 16 Proxy (renamed from middleware).
 * Enforces server-side authentication on all admin pages and admin API routes.
 */
export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Read the session cookie from the request
  const sessionCookie = request.cookies.get(ADMIN_COOKIE_NAME);
  const token = sessionCookie?.value;
  const isValidSession = token ? verifySessionToken(token) !== null : false;

  // --- If visiting /admin/login while already authenticated, redirect to /admin ---
  if (pathname === '/admin/login') {
    // Signed correctly, but made with an old password (see requireAdminPage)
    if (request.nextUrl.searchParams.has('ended')) {
      const response = NextResponse.next();
      response.cookies.delete(ADMIN_COOKIE_NAME);
      return response;
    }
    if (isValidSession) {
      return NextResponse.redirect(new URL('/admin', request.url));
    }
    return NextResponse.next();
  }

  // --- Admin pages: redirect to login if not authenticated ---
  if (pathname.startsWith('/admin')) {
    if (!isValidSession) {
      const loginUrl = new URL('/admin/login', request.url);
      return NextResponse.redirect(loginUrl);
    }
  }

  // --- Admin API routes: return 401 JSON if not authenticated ---
  // Protect: /api/questions, /api/candidates, /api/results, /api/grading, /api/tests
  const protectedApiPrefixes = [
    '/api/questions',
    '/api/candidates',
    '/api/results',
    '/api/grading',
    '/api/tests',
  ];

  const isProtectedApi = protectedApiPrefixes.some((prefix) =>
    pathname.startsWith(prefix)
  );

  if (isProtectedApi && !isValidSession) {
    return NextResponse.json(
      { success: false, error: 'Authentication required' },
      { status: 401 }
    );
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    // Admin pages (excluding login page)
    '/admin/:path*',
    // Admin API routes
    '/api/questions/:path*',
    '/api/candidates/:path*',
    '/api/results/:path*',
    '/api/grading/:path*',
    '/api/tests/:path*',
  ],
};

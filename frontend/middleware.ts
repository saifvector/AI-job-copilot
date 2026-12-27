import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

const PUBLIC_PATHS = new Set([
  '/',
  '/login',
  '/register',
  '/forgot-password',
  '/reset-password',
  '/verify-email',
]);

const ACCESS_COOKIE = 'ajc_access_token';
const REFRESH_COOKIE = 'ajc_refresh_token';

/**
 * Edge middleware provides an immediate redirect before private workspace HTML renders.
 * Note: This cookie-presence check is a UX gate only; all actual authorization is
 * enforced server-side on every FastAPI endpoint via verified session & ownership checks.
 */
export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (
    pathname.startsWith('/_next') ||
    pathname.startsWith('/api') ||
    pathname.startsWith('/backend-api') ||
    pathname.includes('.') ||
    PUBLIC_PATHS.has(pathname)
  ) {
    return NextResponse.next();
  }

  const hasAuthCookie =
    request.cookies.has(ACCESS_COOKIE) || request.cookies.has(REFRESH_COOKIE);

  if (!hasAuthCookie) {
    const loginUrl = new URL('/login', request.url);
    const nextPath = pathname + (request.nextUrl.search || '');
    loginUrl.searchParams.set('next', nextPath);
    return NextResponse.redirect(loginUrl);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'],
};

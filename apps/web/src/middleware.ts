import { NextRequest, NextResponse } from 'next/server';

// Coarse, UX-only gate: redirects obviously-unauthenticated/wrong-role requests
// before the page even renders, using a non-sensitive role hint cookie. This is
// NOT the security boundary - every API call is independently re-authorized by
// the backend against the real (httpOnly) session, regardless of what this does.
const ROLE_HINT_COOKIE = 'ps_role_hint';

const roleForPrefix = (pathname: string): 'SUPER_ADMIN' | 'COMPANY_ADMIN' | null => {
  if (pathname.startsWith('/admin')) return 'SUPER_ADMIN';
  if (pathname.startsWith('/provider')) return 'COMPANY_ADMIN';
  return null;
};

export function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const requiredRole = roleForPrefix(pathname);
  if (!requiredRole) return NextResponse.next();

  const roleHint = req.cookies.get(ROLE_HINT_COOKIE)?.value;

  if (!roleHint) {
    const loginUrl = new URL('/login', req.url);
    loginUrl.searchParams.set('redirect', pathname);
    return NextResponse.redirect(loginUrl);
  }

  if (roleHint !== requiredRole) {
    // Signed in, just not as the role this section needs - send them to their own portal.
    const fallback = roleHint === 'SUPER_ADMIN' ? '/admin' : roleHint === 'COMPANY_ADMIN' ? '/provider' : '/login';
    return NextResponse.redirect(new URL(fallback, req.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/admin/:path*', '/provider/:path*'],
};

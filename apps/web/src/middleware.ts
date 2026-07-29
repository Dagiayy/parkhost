import { NextRequest, NextResponse } from 'next/server';

// Coarse, UX-only gate: redirects obviously-unauthenticated/wrong-role requests
// before the page even renders, using a non-sensitive role hint cookie. This is
// NOT the security boundary - every API call is independently re-authorized by
// the backend against the real (httpOnly) session, regardless of what this does.
const ROLE_HINT_COOKIE = 'ps_role_hint';

// Every Admin Dashboard role (SUPER_ADMIN + the five Phase 13 roles) shares the /admin
// prefix - narrower per-page access is enforced inside /admin itself (nested RoleGuards,
// UI gating), not by this coarse edge check.
const ADMIN_ROLES = new Set(['SUPER_ADMIN', 'OPS_ADMIN', 'FINANCE_ADMIN', 'SUPPORT_AGENT', 'ONBOARDING_OFFICER', 'REPORTING_ONLY']);

const rolesForPrefix = (pathname: string): Set<string> | null => {
  if (pathname.startsWith('/admin')) return ADMIN_ROLES;
  if (pathname.startsWith('/provider')) return new Set(['COMPANY_ADMIN']);
  return null;
};

function fallbackPortalFor(roleHint: string | undefined): string {
  if (roleHint && ADMIN_ROLES.has(roleHint)) return '/admin';
  if (roleHint === 'COMPANY_ADMIN') return '/provider';
  return '/login';
}

export function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const requiredRoles = rolesForPrefix(pathname);
  if (!requiredRoles) return NextResponse.next();

  const roleHint = req.cookies.get(ROLE_HINT_COOKIE)?.value;

  if (!roleHint) {
    const loginUrl = new URL('/login', req.url);
    loginUrl.searchParams.set('redirect', pathname);
    return NextResponse.redirect(loginUrl);
  }

  if (!requiredRoles.has(roleHint)) {
    // Signed in, just not as a role this section needs - send them to their own portal.
    return NextResponse.redirect(new URL(fallbackPortalFor(roleHint), req.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/admin/:path*', '/provider/:path*'],
};

import { Request, Response } from 'express';
import { env } from '../../config/env';

const REFRESH_COOKIE = 'refresh_token';
// Readable (non-httpOnly) hint cookie so the frontend's edge middleware can redirect
// without a flash of protected content. It is NEVER treated as proof of identity -
// every API request is still re-authorized server-side against the Bearer token.
const ROLE_HINT_COOKIE = 'ps_role_hint';

export function setRefreshCookie(res: Response, token: string) {
  res.cookie(REFRESH_COOKIE, token, {
    httpOnly: true,
    secure: env.COOKIE_SECURE,
    sameSite: 'strict',
    domain: env.COOKIE_DOMAIN,
    path: '/api/auth', // only sent to auth endpoints - refresh, logout
    maxAge: env.JWT_REFRESH_TTL_DAYS * 24 * 60 * 60 * 1000,
  });
}

export function setRoleHintCookie(res: Response, role: string) {
  res.cookie(ROLE_HINT_COOKIE, role, {
    httpOnly: false,
    secure: env.COOKIE_SECURE,
    sameSite: 'strict',
    domain: env.COOKIE_DOMAIN,
    path: '/',
    maxAge: env.JWT_REFRESH_TTL_DAYS * 24 * 60 * 60 * 1000,
  });
}

export function clearRefreshCookie(res: Response) {
  res.clearCookie(REFRESH_COOKIE, {
    httpOnly: true,
    secure: env.COOKIE_SECURE,
    sameSite: 'strict',
    domain: env.COOKIE_DOMAIN,
    path: '/api/auth',
  });
}

export function clearRoleHintCookie(res: Response) {
  res.clearCookie(ROLE_HINT_COOKIE, {
    httpOnly: false,
    secure: env.COOKIE_SECURE,
    sameSite: 'strict',
    domain: env.COOKIE_DOMAIN,
    path: '/',
  });
}

export function getRefreshCookie(req: Request): string | undefined {
  return req.cookies?.[REFRESH_COOKIE];
}

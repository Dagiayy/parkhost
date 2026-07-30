import { NextFunction, Request, Response } from 'express';
import { Role } from '@prisma/client';
import { verifyAccessToken } from '../modules/auth/tokens';
import { setLogContext } from '../lib/logContext';

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      user?: { id: string; role: Role; email: string; companyId?: string; accessToken: string };
    }
  }
}

/** Authentication: proves who is calling. Must run before requireRole, which proves what they're allowed to do. */
export function requireAuth(req: Request, res: Response, next: NextFunction) {
  const header = req.headers.authorization;
  if (!header?.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Unauthorized', message: 'Missing bearer token' });
  }

  const accessToken = header.slice('Bearer '.length);
  try {
    const payload = verifyAccessToken(accessToken);
    req.user = { id: payload.sub, role: payload.role, email: payload.email, companyId: payload.companyId, accessToken };
    setLogContext({ actorId: payload.sub, companyId: payload.companyId });
    next();
  } catch {
    return res.status(401).json({ error: 'Unauthorized', message: 'Invalid or expired access token' });
  }
}

/**
 * Populates req.user when a valid token is presented, but never rejects the request -
 * for routes that serve a different (usually broader) result set to an authenticated
 * caller without requiring login (e.g. GET /facilities: SUPER_ADMIN/COMPANY_ADMIN see
 * every status, everyone else sees the public APPROVED+ACTIVE view). Without this, such
 * a route can only ever see req.user as undefined - even a valid Bearer token on the
 * request goes unrecognized, since requireAuth is the only thing that ever sets it.
 */
export function optionalAuth(req: Request, _res: Response, next: NextFunction) {
  const header = req.headers.authorization;
  if (!header?.startsWith('Bearer ')) {
    return next();
  }

  const accessToken = header.slice('Bearer '.length);
  try {
    const payload = verifyAccessToken(accessToken);
    req.user = { id: payload.sub, role: payload.role, email: payload.email, companyId: payload.companyId, accessToken };
    setLogContext({ actorId: payload.sub, companyId: payload.companyId });
  } catch {
    // An invalid/expired token on an optional-auth route just falls back to the
    // unauthenticated view, rather than rejecting the request outright.
  }
  next();
}

/** Authorization: an authenticated user still only gets resources their role explicitly allows. */
export function requireRole(...roles: Role[]) {
  return (req: Request, res: Response, next: NextFunction) => {
    if (!req.user) {
      return res.status(401).json({ error: 'Unauthorized' });
    }
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({ error: 'Forbidden', message: 'You do not have access to this resource' });
    }
    next();
  };
}

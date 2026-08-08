import { NextFunction, Request, Response } from 'express';
import { Permission } from '@prisma/client';
import { prisma } from '../lib/prisma';
import { redis } from '../lib/redis';
import { logger } from '../lib/logger';

// Permission grants change rarely (an admin editing a user, or a re-role) but were being
// re-fetched from the DB on every single permission-gated request via requirePermission()
// - one more ~700ms-per-round-trip tax (see the network-latency finding against this
// project's remote Supabase instance) on top of everything else the request already
// pays. Cache is pure acceleration per redis.ts's own contract: a cold/failed Redis just
// falls through to the DB read below, never serves wrong data, and every mutation site
// (setDefaultPermissions, updateUserPermissions) explicitly invalidates rather than
// relying on the short TTL alone.
const CACHE_TTL_SECONDS = 60;
const cacheKey = (userId: string) => `perm:${userId}`;

export async function getUserPermissions(userId: string): Promise<Set<Permission>> {
  try {
    const cached = await redis.get(cacheKey(userId));
    if (cached !== null) {
      return new Set(JSON.parse(cached) as Permission[]);
    }
  } catch (err) {
    logger.warn({ err, userId }, 'Permission cache read failed, falling back to DB');
  }

  const rows = await prisma.userPermission.findMany({ where: { userId }, select: { permission: true } });
  const permissions = rows.map((r) => r.permission);

  // Awaited, not fire-and-forget: a background write that completes AFTER a concurrent
  // invalidateUserPermissionsCache() call would silently resurrect the stale value it was
  // supposed to clear (verified this actually happens under back-to-back requests, not
  // just theoretical). Redis is local (docker-compose, not the remote Postgres this cache
  // exists to route around), so this costs low-single-digit ms, not the hundreds of ms a
  // fire-and-forget write was trying to avoid paying synchronously.
  try {
    await redis.set(cacheKey(userId), JSON.stringify(permissions), 'EX', CACHE_TTL_SECONDS);
  } catch (err) {
    logger.warn({ err, userId }, 'Permission cache write failed');
  }

  return new Set(permissions);
}

/** Call after any write to UserPermission so a change is visible immediately rather than waiting out the TTL. */
export async function invalidateUserPermissionsCache(userId: string): Promise<void> {
  try {
    await redis.del(cacheKey(userId));
  } catch (err) {
    logger.warn({ err, userId }, 'Permission cache invalidation failed');
  }
}

// Routed through the same cached getUserPermissions() rather than its own COUNT query -
// a user's permission set is at most 8 rows, so fetching the (likely cached) full set and
// checking membership is cheaper than a second, uncached DB round trip.
export async function hasPermission(userId: string, permission: Permission): Promise<boolean> {
  const granted = await getUserPermissions(userId);
  return granted.has(permission);
}

/**
 * Data-driven authorization - checks the user's actual granted permission rows, never
 * `req.user.role`. This is deliberate, not an oversight: branching on role here would be
 * exactly the "if role == super_admin, allow everything" shortcut CLAUDE.md warns
 * against, and it stops working the moment a role's permission set needs to differ from
 * what its name implies (Phase 13's Ops/Finance/Support/Onboarding/Reporting roles).
 *
 * Requires ALL listed permissions. Must run after requireAuth (needs req.user); running
 * after requireRole too is conventional here but not required - the two checks are
 * independent layers (role = what kind of actor, permission = what they're specifically
 * allowed to do).
 */
export function requirePermission(...permissions: Permission[]) {
  return async (req: Request, res: Response, next: NextFunction) => {
    if (!req.user) {
      return res.status(401).json({ error: 'Unauthorized' });
    }
    const granted = await getUserPermissions(req.user.id);
    const missing = permissions.filter((p) => !granted.has(p));
    if (missing.length > 0) {
      return res.status(403).json({
        error: 'Forbidden',
        message: `Missing required permission(s): ${missing.join(', ')}`,
      });
    }
    next();
  };
}

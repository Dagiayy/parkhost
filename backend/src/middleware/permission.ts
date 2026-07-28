import { NextFunction, Request, Response } from 'express';
import { Permission } from '@prisma/client';
import { prisma } from '../lib/prisma';

export async function getUserPermissions(userId: string): Promise<Set<Permission>> {
  const rows = await prisma.userPermission.findMany({ where: { userId }, select: { permission: true } });
  return new Set(rows.map((r) => r.permission));
}

export async function hasPermission(userId: string, permission: Permission): Promise<boolean> {
  const count = await prisma.userPermission.count({ where: { userId, permission } });
  return count > 0;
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

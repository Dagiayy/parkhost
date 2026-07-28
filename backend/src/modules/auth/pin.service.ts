import bcrypt from 'bcryptjs';
import { Request } from 'express';
import { Role } from '@prisma/client';
import { prisma } from '../../lib/prisma';
import { AuditLogger } from '../../lib/audit';
import { AuthError } from './auth.service';

/**
 * "Shift-start gate, not an auth step" (matches the mobile attendant app's own
 * shift_controller.dart comment, predating this backend implementation) - the caller
 * already holds a valid access token by the time this runs (requireAuth ran first in
 * the route chain). This never issues a session; it only confirms the presented PIN
 * matches and records that confirmation. pinRateLimiter (middleware/rateLimit.ts) is
 * what actually makes a 4-digit PIN safe to check server-side - without it, 10,000
 * possible values would be trivially brute-forceable even post-auth.
 */
export async function verifyShiftPin(actor: { id: string; role: Role; companyId?: string | null }, pin: string, req: Request): Promise<void> {
  const user = await prisma.user.findUnique({ where: { id: actor.id }, select: { pinHash: true } });

  // No pinHash set is a real, distinguishable case (an attendant created before this
  // feature, or some future non-attendant caller) - still a generic message to the
  // client so a failed guess and "no PIN configured" aren't distinguishable externally.
  const matches = user?.pinHash ? await bcrypt.compare(pin, user.pinHash) : false;

  if (!matches) {
    await AuditLogger.record({
      actor,
      action: 'attendant.shift_start_failed',
      success: false,
      entityType: 'User',
      entityId: actor.id,
      companyId: actor.companyId,
      req,
    });
    throw new AuthError('Invalid PIN', 401);
  }

  await AuditLogger.record({
    actor,
    action: 'attendant.shift_start',
    entityType: 'User',
    entityId: actor.id,
    companyId: actor.companyId,
    req,
  });
}

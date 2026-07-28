import { Request } from 'express';
import { Role } from '@prisma/client';
import { prisma } from '../../lib/prisma';
import { AuditLogger } from '../../lib/audit';
import { UpdateDriverProfileInput } from './drivers.schemas';

const driverProfileSelect = {
  id: true,
  name: true,
  email: true,
  phone: true,
  phoneVerifiedAt: true,
  role: true,
  preferredLanguage: true,
  emergencyContactName: true,
  emergencyContactPhone: true,
  createdAt: true,
} as const;

/** Self-service only - actor.id is always the caller's own id, never a route param, so there's no ownership check to make. */
export async function updateDriverProfile(actor: { id: string; role: Role }, data: UpdateDriverProfileInput, req: Request) {
  const before = await prisma.user.findUniqueOrThrow({ where: { id: actor.id }, select: driverProfileSelect });

  const updated = await prisma.user.update({
    where: { id: actor.id },
    data: {
      preferredLanguage: data.preferredLanguage,
      emergencyContactName: data.emergencyContactName,
      emergencyContactPhone: data.emergencyContactPhone,
    },
    select: driverProfileSelect,
  });

  await AuditLogger.record({
    actor,
    action: 'driver.profile_update',
    entityType: 'User',
    entityId: actor.id,
    beforeState: {
      preferredLanguage: before.preferredLanguage,
      emergencyContactName: before.emergencyContactName,
      emergencyContactPhone: before.emergencyContactPhone,
    },
    afterState: {
      preferredLanguage: updated.preferredLanguage,
      emergencyContactName: updated.emergencyContactName,
      emergencyContactPhone: updated.emergencyContactPhone,
    },
    req,
  });

  return updated;
}
